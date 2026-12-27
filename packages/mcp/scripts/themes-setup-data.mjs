// Theme and setup facts for `lumen_get_tokens` themes and `lumen_get_setup`.
//
// Every value is read from a canonical repository source at generation time: the token document,
// the font catalog, core theme stylesheets, adapter package exports, native theme sources, the CLI
// sources and package READMEs. A missing or renamed source fails generation instead of shipping a
// stale guess. Inputs are trusted repository files; parsing still uses linear scans.
import { access, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import ts from 'typescript'

const fail = message => {
  throw new Error(`lumen-mcp themes/setup: ${message}`)
}

const exists = async path => {
  try {
    await access(path)

    return true
  } catch {
    return false
  }
}

// --- Markdown helpers -----------------------------------------------------------------------

const headingLevel = line => {
  let level = 0

  while (line[level] === '#') level += 1

  return level > 0 && line[level] === ' ' ? level : 0
}

// Lines below an exact heading, up to the next heading of the same or a higher level. Fenced code
// is skipped while looking for headings, so shell comments inside a block never end a section.
const markdownSection = (markdown, heading) => {
  const level = headingLevel(heading)
  const section = []
  let fenced = false
  let inside = false

  for (const line of markdown.split('\n')) {
    const fence = line.startsWith('```')

    if (!inside) {
      if (fence) fenced = !fenced
      else if (!fenced && line.trimEnd() === heading) inside = true

      continue
    }

    if (fence) fenced = !fenced
    else if (!fenced) {
      const lineLevel = headingLevel(line)

      if (lineLevel > 0 && lineLevel <= level) break
    }

    section.push(line)
  }

  return section.join('\n')
}

const fencedBlocks = markdown => {
  const blocks = []
  let current

  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) {
      if (current) {
        blocks.push({ code: current.lines.join('\n').trimEnd(), language: current.language })

        current = undefined
      } else {
        current = { language: line.slice(3).trim(), lines: [] }
      }

      continue
    }

    current?.lines.push(line)
  }

  return blocks
}

const requireBlock = (markdown, heading, predicate, label) => {
  const block = fencedBlocks(markdownSection(markdown, heading)).find(predicate)

  if (!block) fail(`missing ${label} under "${heading}"`)

  return block
}

// Paragraphs outside fenced code, joined into single lines.
const paragraphs = markdown => {
  const result = []
  let current = []
  let fenced = false

  const flush = () => {
    if (current.length > 0) result.push(current.join(' '))

    current = []
  }

  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) {
      flush()

      fenced = !fenced

      continue
    }

    if (fenced) continue

    if (line.trim() === '') flush()
    else current.push(line.trim())
  }

  flush()

  return result
}

const requireParagraph = (markdown, heading, prefix, label) => {
  const paragraph = paragraphs(markdownSection(markdown, heading)).find(text => text.startsWith(prefix))

  if (!paragraph) fail(`missing ${label} under "${heading}"`)

  return paragraph
}

const firstSentence = text => {
  const end = text.indexOf('. ')

  return end === -1 ? text : text.slice(0, end + 1)
}

const docsUrlPrefix = 'https://lumen.santi020k.com/docs/'

// The first Lumen documentation link in a README, read up to the first character outside a URL path.
const firstDocsUrl = (markdown, label) => {
  const start = markdown.indexOf(docsUrlPrefix)

  if (start === -1) fail(`${label} has no ${docsUrlPrefix} link`)

  let end = start + docsUrlPrefix.length

  while (end < markdown.length && /[a-z0-9/-]/.test(markdown[end])) end += 1

  return markdown.slice(start, end).replace(/\/$/, '')
}

const requireText = (source, text, label) => {
  if (!source.includes(text)) fail(`${label} no longer contains ${JSON.stringify(text)}`)
}

// --- CSS helpers ----------------------------------------------------------------------------

// Values of `[attribute="value"]` selectors. Suffix selectors such as `[data-theme$="-dark"]` are ignored.
const attributeValues = (css, attribute) => {
  const values = new Set()
  const marker = `[${attribute}="`
  let index = css.indexOf(marker)

  while (index !== -1) {
    const start = index + marker.length
    const end = css.indexOf('"', start)

    if (end === -1) break

    values.add(css.slice(start, end))

    index = css.indexOf(marker, end)
  }

  return values
}

// Custom properties of the first rule whose complete selector is `selector`.
const ruleDeclarations = (css, selector) => {
  const start = css.indexOf(`${selector} {`)

  if (start === -1) return {}

  const bodyStart = css.indexOf('{', start) + 1
  const bodyEnd = css.indexOf('}', bodyStart)
  const declarations = {}

  for (const line of css.slice(bodyStart, bodyEnd).split('\n')) {
    const declaration = line.trim()

    if (!declaration.startsWith('--') || !declaration.endsWith(';')) continue

    const separator = declaration.indexOf(':')

    if (separator === -1) continue

    declarations[declaration.slice(2, separator)] = declaration.slice(separator + 1, -1).trim()
  }

  return declarations
}

const firstDeclaration = (css, property) => {
  const marker = `${property}:`
  const start = css.indexOf(marker)

  if (start === -1) return null

  const end = css.indexOf(';', start)

  return end === -1 ? null : css.slice(start + marker.length, end).trim()
}

// Font files that `@font-face` rules load from the package's fonts/ directory.
const selfHostedFontFiles = css => {
  const files = new Set()
  const marker = 'src: url("'
  let index = css.indexOf(marker)

  while (index !== -1) {
    const start = index + marker.length
    const end = css.indexOf('"', start)

    if (end === -1) break

    const url = css.slice(start, end)

    if (url.includes('/fonts/')) files.add(url.slice(url.lastIndexOf('/') + 1))

    index = css.indexOf(marker, end)
  }

  return files
}

const stemOf = path => path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.'))

// --- Theme sources --------------------------------------------------------------------------

const themeAdapterPackages = [
  ['@santi020k/lumen-astro', 'packages/astro'],
  ['@santi020k/lumen-react', 'packages/react'],
  ['@santi020k/lumen-elements', 'packages/elements'],
  ['@santi020k/lumen', 'packages/lumen']
]

const docsFamilyAliases = { lumen: 'default' }

const unwrapExpression = expression => {
  let current = expression

  while (ts.isAsExpression(current) || ts.isParenthesizedExpression(current) || ts.isSatisfiesExpression(current)) {
    current = current.expression
  }

  return current
}

// Labels and one-line descriptions come from the docs theme picker, the product's own theme copy.
const parseSiteThemeFamilies = source => {
  const file = ts.createSourceFile('site-themes.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  let elements

  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue

    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== 'siteThemeFamilies') continue

      const initializer = declaration.initializer && unwrapExpression(declaration.initializer)

      if (initializer && ts.isArrayLiteralExpression(initializer)) elements = initializer.elements
    }
  }

  if (!elements) fail('siteThemeFamilies was not found in apps/docs/src/data/site-themes.ts')

  return elements.map(element => {
    if (!ts.isObjectLiteralExpression(element)) fail('siteThemeFamilies entries must be object literals')

    const read = name => {
      const property = element.properties.find(
        entry => ts.isPropertyAssignment(entry) && entry.name.getText(file) === name
      )

      if (!property || !ts.isPropertyAssignment(property)) return

      if (ts.isStringLiteral(property.initializer)) return property.initializer.text

      return property.initializer.kind === ts.SyntaxKind.NullKeyword ? null : undefined
    }

    const family = {
      description: read('description'),
      label: read('label'),
      preset: read('preset'),
      value: read('value')
    }

    if (!family.value || !family.label || !family.description || family.preset === undefined) {
      fail(`siteThemeFamilies entry ${family.value ?? '(unknown)'} needs label, value, preset and description`)
    }

    return family
  })
}

const readJson = async path => JSON.parse(await readFile(path, 'utf8'))

const loadThemeAdapters = async p =>
  Promise.all(
    themeAdapterPackages.map(async ([packageName, directory]) => ({
      directory,
      manifest: await readJson(p(directory, 'package.json')),
      packageName
    }))
  )

// The adapters that export a stylesheet, each verified against the file the export points to.
const stylesheetImports = async (p, adapters, stylesheet) => {
  const imports = []

  for (const adapter of adapters) {
    const target = adapter.manifest.exports?.[`./${stylesheet}`]

    if (typeof target !== 'string') continue

    if (!(await exists(p(adapter.directory, target))))
      fail(`${adapter.packageName} exports ./${stylesheet} but ${target} is missing`)

    imports.push({ packageName: adapter.packageName, statement: `import '${adapter.packageName}/${stylesheet}'` })
  }

  return imports
}

const linesOf = source => source.split('\n').map(line => line.trim())

const parseReactNativeThemes = async p => {
  const manifest = await readJson(p('packages/react-native/package.json'))
  const presetSource = await readFile(p('packages/react-native/src/theme-presets.generated.ts'), 'utf8')
  const provider = await readFile(p('packages/react-native/src/provider.tsx'), 'utf8')
  const fonts = await readFile(p('packages/react-native/src/fonts.ts'), 'utf8')
  const readme = await readFile(p('packages/react-native/README.md'), 'utf8')

  requireText(provider, 'definition?: LumenThemeDefinition', 'React Native LumenProvider')
  requireText(provider, 'preset?: LumenThemePreset', 'React Native LumenProvider')
  requireText(fonts, 'lumenThemeFontSources', 'React Native fonts entry')
  requireText(readme, 'lumenThemeFontSources(', 'React Native README')
  requireText(readme, 'lumenThemeFonts.inter.source', 'React Native README')

  if (!manifest.exports?.['./fonts']) fail('@santi020k/lumen-react-native no longer exports ./fonts')

  // Top-level keys of lumenThemePresetDefinitions, written as `  "studio": {`.
  const presets = presetSource
    .split('\n')
    .filter(line => line.startsWith('  "') && line.endsWith('": {'))
    .map(line => line.slice(3, -4))

  const named = new Map()

  for (const key of Object.keys(manifest.exports ?? {})) {
    if (!key.startsWith('./themes/')) continue

    const id = key.slice('./themes/'.length)
    const source = await readFile(p('packages/react-native/src/themes', `${id}.ts`), 'utf8')
    const exportLine = linesOf(source).find(line => line.startsWith('export { ') && line.includes(' } from '))
    const exportName = exportLine?.slice('export { '.length, exportLine.indexOf(' } from '))

    if (!exportName || !/^\w+$/.test(exportName)) fail(`React Native theme ${id} has no single named export`)

    named.set(id, exportName)
  }

  return { named, presets }
}

const parseSwiftThemes = async p => {
  const presetSource = await readFile(p('packages/swift/Sources/LumenUI/ThemePresets.generated.swift'), 'utf8')
  const namedSource = await readFile(p('packages/swift/Sources/LumenUI/NamedThemes.generated.swift'), 'utf8')
  const theme = await readFile(p('packages/swift/Sources/LumenUI/LumenTheme.swift'), 'utf8')

  requireText(theme, 'func lumenThemeScope(_ definition: LumenNamedTheme', 'SwiftUI LumenTheme.swift')
  requireText(theme, 'preset: LumenThemePreset, scheme: LumenColorScheme', 'SwiftUI LumenTheme.swift')
  requireText(theme, 'func lumenTheme(', 'SwiftUI LumenTheme.swift')
  requireText(theme, 'public static var system: LumenTheme', 'SwiftUI LumenTheme.swift')

  const enumStart = presetSource.indexOf('enum LumenThemePreset')

  if (enumStart === -1) fail('SwiftUI LumenThemePreset enum is missing')

  // The enum's cases come first, one per line, before its members.
  const presets = []

  for (const line of linesOf(presetSource.slice(presetSource.indexOf('{', enumStart) + 1))) {
    if (line === '' && presets.length === 0) continue

    if (!line.startsWith('case ')) break

    presets.push(line.slice('case '.length).replaceAll('`', ''))
  }

  if (presets.length === 0) fail('SwiftUI LumenThemePreset has no cases')

  const named = linesOf(namedSource)
    .filter(line => line.startsWith('static let ') && line.endsWith(' = LumenNamedTheme('))
    .map(line => line.slice('static let '.length, -' = LumenNamedTheme('.length))

  return { named, presets }
}

const parseComposeThemes = async p => {
  const directory = 'packages/compose/src/main/kotlin/com/santi020k/lumen'
  const presetSource = await readFile(p(directory, 'ThemePresets.generated.kt'), 'utf8')
  const namedSource = await readFile(p(directory, 'NamedThemes.generated.kt'), 'utf8')
  const theme = await readFile(p(directory, 'LumenTheme.kt'), 'utf8')

  requireText(theme, 'fun LumenThemeScope(', 'Compose LumenTheme.kt')
  requireText(theme, 'preset: LumenThemePreset = LumenThemePreset.Default', 'Compose LumenTheme.kt')

  const enumStart = presetSource.indexOf('enum class LumenThemePreset {')

  if (enumStart === -1) fail('Compose LumenThemePreset enum is missing')

  const entriesStart = enumStart + 'enum class LumenThemePreset {'.length
  const presets = presetSource
    .slice(entriesStart, presetSource.indexOf(';', entriesStart))
    .split(',')
    .map(entry => entry.trim())
    .filter(Boolean)

  const named = linesOf(namedSource)
    .filter(line => line.startsWith('val ') && line.endsWith(' = LumenNamedTheme('))
    .map(line => line.slice('val '.length, -' = LumenNamedTheme('.length))

  return { named, presets }
}

const parseDioxusPresets = async p => {
  const source = await readFile(p('packages/dioxus/src/theme.rs'), 'utf8')
  const css = await readFile(p('packages/dioxus/assets/lumen.css'), 'utf8')
  const implStart = source.indexOf('impl LumenPreset {')

  if (implStart === -1) fail('Dioxus LumenPreset impl is missing')

  const presets = new Map()

  // Match arms written as `Self::Paper => "paper",`.
  for (const line of linesOf(source.slice(implStart, source.indexOf('\n}\n', implStart)))) {
    if (!line.startsWith('Self::') || !line.endsWith('",')) continue

    const arrow = line.indexOf(' => "')

    if (arrow === -1) continue

    presets.set(line.slice(arrow + ' => "'.length, -2), line.slice('Self::'.length, arrow))
  }

  for (const id of presets.keys()) {
    if (!attributeValues(css, 'data-lumen-preset').has(id)) fail(`Dioxus LUMEN_CSS lacks the ${id} preset`)
  }

  return presets
}

const parseGpuiPresets = async p => {
  const source = await readFile(p('packages/gpui-theme/src/theme.rs'), 'utf8')
  const implStart = source.indexOf('pub const fn slug(self)')

  if (implStart === -1) fail('packages/gpui-theme/src/theme.rs lacks LumenPreset::slug')

  const presets = new Map()

  for (const line of linesOf(source.slice(implStart, source.indexOf('\n    }\n', implStart)))) {
    if (!line.startsWith('Self::') || !line.endsWith('",')) continue

    const arrow = line.indexOf(' => "')

    if (arrow === -1) continue

    presets.set(line.slice(arrow + ' => "'.length, -2), line.slice('Self::'.length, arrow))
  }

  for (const id of presets.keys()) {
    if (!(await exists(p(`packages/gpui-theme/themes/lumen-${id}.json`)))) {
      fail(`packages/gpui-theme/themes/lumen-${id}.json is missing`)
    }
  }

  return presets
}

const lowerSymbol = symbol => symbol.toLowerCase()

const focusedThemeEntries = async p => {
  const arkExports = await readFile(p('packages/arkui/Index.ets'), 'utf8')
  const arkTheme = await readFile(p('packages/arkui/src/main/ets/theme/LumenTheme.ets'), 'utf8')
  const arkFonts = await readFile(p('packages/arkui/src/main/ets/fonts/FontCatalog.generated.ts'), 'utf8')
  const widget = await readFile(p('packages/swift-widget/Sources/LumenWidgetUI/WidgetComponents.swift'), 'utf8')
  const wear = await readFile(
    p('packages/compose/wear/src/main/kotlin/com/santi020k/lumen/wear/WearComponents.kt'),
    'utf8'
  )

  requireText(arkExports, 'export { LumenTheme }', 'ArkUI public exports')
  requireText(arkExports, 'LumenColorSchemePreference,', 'ArkUI public exports')
  requireText(arkTheme, 'LumenColorSchemePreference.System', 'ArkUI theme')
  requireText(arkExports, 'export { LumenFontFamily }', 'ArkUI public font exports')
  requireText(arkTheme, 'fontFamily: string = LumenFontFamily.Inter', 'ArkUI default font')
  requireText(arkTheme, 'this.getUIContext().getFont().registerFont', 'ArkUI font registration')
  requireText(arkTheme, 'this.onFontRegistrationError(family)', 'ArkUI font failure callback')
  for (const family of ['System', 'Inter', 'Manrope', 'BricolageGrotesque', 'Montserrat', 'Geist', 'JetbrainsMono'])
    requireText(arkFonts, `  ${family} = `, 'ArkUI font catalog')
  requireText(widget, 'public struct LumenWidgetText:', 'WidgetKit components')
  requireText(widget, '.modifier(LumenWidgetForegroundModifier(tone: tone))', 'WidgetKit semantic rendering')
  requireText(wear, 'fun LumenWearTheme(', 'Wear theme')
  requireText(wear, 'package com.santi020k.lumen', 'Wear public package')

  const wearStart = wear.indexOf('fun LumenWearTheme(')
  const wearBody = wear.indexOf('\n) {', wearStart)

  if (wearBody === -1) fail('Wear theme signature is incomplete')

  const wearNamedThemes = linesOf(wear.slice(wearStart, wearBody)).includes('theme: LumenNamedTheme? = null,')

  if (wearNamedThemes) {
    requireText(
      wear.slice(wearBody, wear.indexOf('\n}', wearBody)),
      'LumenThemeScope(theme = theme, darkTheme = darkTheme, values = values, content = content)',
      'Wear named-theme scope'
    )
  }

  const entries = [
    {
      api: 'LumenTheme',
      importStatement:
        "import { LumenTheme, LumenColorSchemePreference, LumenFontFamily } from '@santi020k/lumen-arkui'",
      notes: [
        'ArkUI pilot. Render one theme inside a built-in root container to publish an application-wide palette.',
        'The default semantic palette follows system light/dark appearance. Pass a LumenNamedThemes entry as namedTheme for its paired colors and font, or supply lightColors and darkColors when the theme appears.',
        'LumenTheme registers bundled Inter by default. Select LumenFontFamily.Manrope, BricolageGrotesque, Montserrat, Geist, JetbrainsMono, or System with fontFamily; custom family strings must already be registered by the application. Registration failures fall back to the system font and invoke onFontRegistrationError.'
      ],
      platform: 'harmonyos',
      usage:
        'LumenTheme({ colorScheme: LumenColorSchemePreference.System, fontFamily: LumenFontFamily.Inter }) { /* application content */ }'
    },
    {
      api: 'LumenWidgetText',
      importStatement: 'import LumenWidgetUI',
      notes: [
        'WidgetKit presentation adapts automatically to the system rendering mode and color scheme; it has no application theme provider or named presets.',
        'Keep widget families and container backgrounds in the extension. Use only the supported iOS, macOS, and watchOS targets.'
      ],
      platform: 'widgetkit',
      usage: 'LumenWidgetText(.verbatim("Status"), style: .body, tone: .primary)'
    },
    {
      api: 'LumenWearTheme',
      importStatement: 'import com.santi020k.lumen.LumenWearTheme',
      notes: [
        'Place LumenWearTheme inside the application-owned Wear Material theme. The default wearable palette is dark; pass darkTheme = false for light.',
        ...(wearNamedThemes
          ? [
              'The shared LumenThemeScope supplies bundled Inter by default and applies named-theme typography and component shapes. Pass a LumenNamedThemes entry through theme; explicit LumenThemeValues through values take precedence over its palette.'
            ]
          : [
              'This Wear source has no named-theme parameter. Applications can provide explicit LumenThemeValues through values when custom styling is required.'
            ])
      ],
      platform: 'wearos',
      usage: 'LumenWearTheme { /* wearable content */ }'
    }
  ]

  requireText(arkExports, 'LumenNamedThemes }', 'ArkUI public named themes')
  requireText(arkTheme, 'namedTheme?: LumenNamedTheme', 'ArkUI named theme input')
  const arkThemes = await readFile(p('packages/arkui/src/main/ets/theme/NamedThemes.generated.ts'), 'utf8')

  return { arkThemes, entries, wearNamedThemes }
}

const nativeThemeEntries = ({ compose, dioxus, focused, gpui, id, isPreset, reactNative, selfHostedFont, swift }) => {
  const entries = []

  if (id === 'default') entries.push(...focused.entries)
  const rnExport = reactNative.named.get(id)

  if (rnExport) {
    entries.push({
      api: rnExport,
      importStatement: `import { ${rnExport} } from '@santi020k/lumen-react-native/themes/${id}'`,
      notes: selfHostedFont
        ? [
            `Text renders the system font unless you opt in. To render its bundled font, pass lumenThemeFontSources(${rnExport}) from @santi020k/lumen-react-native/fonts to your font loader, such as expo-font useFonts, then add fonts="bundled" to LumenProvider.`
          ]
        : [],
      platform: 'react-native',
      usage: `<LumenProvider scheme="system" definition={${rnExport}}>`
    })
  } else if (isPreset && reactNative.presets.includes(id)) {
    entries.push({
      api: `preset="${id}"`,
      importStatement: "import { LumenProvider } from '@santi020k/lumen-react-native'",
      // Only the default preset renders Inter on iOS, once the app registers the bundled file and opts in.
      notes:
        id === 'default' && selfHostedFont
          ? [
              'Text renders the system font unless you opt in. To render Inter on iOS, register lumenThemeFonts.inter.source from @santi020k/lumen-react-native/fonts under the family Inter, then add fonts="bundled" to LumenProvider; Android keeps the system font unless the app registers static weights.'
            ]
          : [],
      platform: 'react-native',
      usage: `<LumenProvider preset="${id}" scheme="system">`
    })
  }

  const swiftNamed = swift.named.find(symbol => lowerSymbol(symbol) === id)
  const swiftPreset = isPreset ? swift.presets.find(symbol => lowerSymbol(symbol) === id) : undefined
  const swiftFontNotes = selfHostedFont
    ? [
        'Link the LumenFonts product and call LumenFonts.register() once at launch to draw its font; until then text uses the system font.'
      ]
    : []

  if (swiftNamed) {
    entries.push({
      api: `LumenNamedTheme.${swiftNamed}`,
      importStatement: 'import LumenUI',
      notes: swiftFontNotes,
      platform: 'swiftui',
      usage: `.lumenThemeScope(.${swiftNamed})`
    })
  } else if (swiftPreset) {
    entries.push({
      api: `LumenThemePreset.${swiftPreset}`,
      importStatement: 'import LumenUI',
      notes: swiftFontNotes,
      platform: 'swiftui',
      usage: `.lumenTheme(LumenTheme(preset: .${swiftPreset}, scheme: .system))`
    })
  }

  const composeNamed = compose.named.find(symbol => lowerSymbol(symbol) === id)
  const composePreset = isPreset ? compose.presets.find(symbol => lowerSymbol(symbol) === id) : undefined

  if (composeNamed) {
    entries.push({
      api: `LumenNamedThemes.${composeNamed}`,
      importStatement: 'import com.santi020k.lumen.LumenNamedThemes\nimport com.santi020k.lumen.LumenThemeScope',
      notes: [],
      platform: 'compose',
      usage: `LumenThemeScope(LumenNamedThemes.${composeNamed}) { AppContent() }`
    })

    if (focused.wearNamedThemes) {
      entries.push({
        api: `LumenNamedThemes.${composeNamed}`,
        importStatement: 'import com.santi020k.lumen.LumenNamedThemes\nimport com.santi020k.lumen.LumenWearTheme',
        notes: [
          'Use the dedicated Wear artifact and LumenWearTheme inside the application-owned Wear Material theme. The shared scope uses bundled theme fonts where defined and keeps inherited typography otherwise; it applies component shapes. darkTheme defaults to true and explicit values take precedence over the named palette.'
        ],
        platform: 'wearos',
        usage: `LumenWearTheme(theme = LumenNamedThemes.${composeNamed}) { /* wearable content */ }`
      })
    }
  } else if (composePreset) {
    entries.push({
      api: `LumenThemePreset.${composePreset}`,
      importStatement: 'import com.santi020k.lumen.LumenTheme\nimport com.santi020k.lumen.LumenThemePreset',
      notes: [],
      platform: 'compose',
      usage: `LumenTheme(preset = LumenThemePreset.${composePreset}) { AppContent() }`
    })
  }

  if (composeNamed && focused.arkThemes.includes(`static readonly ${composeNamed}: LumenNamedTheme`)) {
    entries.push({
      api: `LumenNamedThemes.${composeNamed}`,
      importStatement: "import { LumenTheme, LumenNamedThemes } from '@santi020k/lumen-arkui'",
      notes: ['ArkUI pilot. The preset supplies paired colors and the body font. Web effects stay on the web.'],
      platform: 'harmonyos',
      usage: `LumenTheme({ namedTheme: LumenNamedThemes.${composeNamed} }) { /* application content */ }`
    })
  }

  const dioxusVariant = dioxus.get(id)

  if (dioxusVariant) {
    entries.push({
      api: `LumenPreset::${dioxusVariant}`,
      importStatement: 'use lumen_dioxus::prelude::*;',
      notes: [],
      platform: 'dioxus',
      usage: `LumenTheme { preset: LumenPreset::${dioxusVariant}, /* app content */ }`
    })
  }

  const gpuiVariant = gpui.get(id)

  if (gpuiVariant) {
    entries.push({
      api: `LumenPreset::${gpuiVariant}`,
      importStatement: 'use lumen_gpui_theme::prelude::*;',
      notes: [
        'Embeds 100+ gpui-component ThemeConfigColors tokens and a harmonized Zed/GPUI highlight syntax theme for both light and dark modes.',
        'Enable the optional `fonts` feature to register Lumen’s bundled variable fonts with cx.text_system().add_fonts(lumen_gpui_theme::fonts::all_font_bytes()).'
      ],
      platform: 'gpui',
      usage: `LumenPreset::${gpuiVariant}.theme_set_json()`
    })
  }

  return entries
}

const colorRoles = ['brand', 'canvas', 'ink']
const schemes = ['light', 'dark']

const tokenColor = (tokenDocument, scheme, role) => {
  const token = tokenDocument.color?.[scheme]?.[role]
  const value = token?.$extensions?.['com.santi020k.lumen']?.cssValue ?? token?.$value

  if (typeof value !== 'string') fail(`token document lacks color.${scheme}.${role}`)

  return value
}

const themeColors = ({ css, family, id, presets, readings, tokenDocument }) =>
  Object.fromEntries(
    schemes.map(scheme => {
      const reading = readings[id]?.[scheme]
      const preset = presets[id]?.colors?.[scheme]
      const rule =
        family.preset === null && id !== 'default'
          ? {
              ...ruleDeclarations(css, `[data-theme="${family.value}-${scheme}"]`),
              ...ruleDeclarations(css, `:root[data-theme="${family.value}-${scheme}"]`)
            }
          : null

      const pick = role => {
        if (reading) return role === 'brand' ? (reading.brand ?? reading['brand-solid']) : reading[role]

        if (rule) return rule[role]

        return preset?.[role]?.css ?? tokenColor(tokenDocument, scheme, role)
      }

      const colors = Object.fromEntries(colorRoles.map(role => [role, pick(role)]))

      for (const role of colorRoles) {
        if (typeof colors[role] !== 'string') fail(`theme ${id} lacks a ${scheme} ${role} color`)
      }

      return [scheme, colors]
    })
  )

// A preset that keeps the foundation's font stack, such as glass, renders the faces the foundation
// self-hosts even though its own stylesheet registers none.
const themeFonts = (css, fontCatalog, foundationCss) => {
  const stack = firstDeclaration(css, '--ui-font')
  const ownFiles = selfHostedFontFiles(css)

  const files =
    ownFiles.size === 0 && stack !== null && stack === firstDeclaration(foundationCss, '--ui-font')
      ? selfHostedFontFiles(foundationCss)
      : ownFiles

  const families = [...files].map(file => {
    const entry = Object.values(fontCatalog.fonts).find(font => Object.values(font.web ?? {}).includes(file))

    if (!entry) fail(`self-hosted font file ${file} is not in fonts/lumen.fonts.json`)

    return entry.family
  })

  const unique = [...new Set(families)]

  return {
    family: unique.length > 0 ? unique.join(', ') : null,
    selfHosted: unique.length > 0,
    stack
  }
}

export const buildThemes = async ({ fontCatalog, repoRoot, tokenDocument }) => {
  const p = (...parts) => join(repoRoot, ...parts)
  const extension = tokenDocument.$extensions?.['com.santi020k.lumen']
  const presets = extension?.themePresets
  const readings = extension?.readingThemes

  if (!presets || !readings) fail('token document lacks themePresets or readingThemes')

  const families = parseSiteThemeFamilies(await readFile(p('apps/docs/src/data/site-themes.ts'), 'utf8'))
  const foundationCss = await readFile(p('packages/core/styles/foundation.css'), 'utf8')
  const stylesheets = new Map()

  for (const directory of ['styles/themes', 'styles/effects']) {
    for (const file of (await readdir(p('packages/core', directory))).filter(name => name.endsWith('.css')).sort()) {
      stylesheets.set(`${directory}/${file}`, await readFile(p('packages/core', directory, file), 'utf8'))
    }
  }

  const adapters = await loadThemeAdapters(p)
  const reactNative = await parseReactNativeThemes(p)
  const swift = await parseSwiftThemes(p)
  const compose = await parseComposeThemes(p)
  const dioxus = await parseDioxusPresets(p)
  const gpui = await parseGpuiPresets(p)
  const focused = await focusedThemeEntries(p)
  const themes = []

  for (const family of families) {
    const id = family.preset ?? docsFamilyAliases[family.value] ?? family.value
    const isPreset = Object.hasOwn(presets, id)

    // A preset or named theme ships a stylesheet whose file name matches the id; a data-theme
    // family such as santi020k-mono lives in the stylesheet that declares its root selectors.
    const stylesheet =
      id === 'default'
        ? null
        : ([...stylesheets.keys()].find(
            path => stemOf(path) === id && attributeValues(stylesheets.get(path), 'data-lumen-preset').has(id)
          ) ??
          [...stylesheets.keys()].find(path => {
            const values = attributeValues(stylesheets.get(path), 'data-theme')

            return family.preset === null && values.has(`${family.value}-light`) && values.has(`${family.value}-dark`)
          }) ??
          null)

    // Docs-only examples, such as the Harbor community theme, ship no Lumen stylesheet.
    if (!isPreset && !stylesheet) continue

    const css = stylesheet ? stylesheets.get(stylesheet) : foundationCss
    const presetAttribute = attributeValues(css, 'data-lumen-preset').has(id) ? id : null

    const themeAttribute =
      family.preset === null && id !== 'default'
        ? { dark: `${family.value}-dark`, light: `${family.value}-light` }
        : null

    if (!presetAttribute && !themeAttribute) fail(`theme ${id} declares neither data-lumen-preset nor data-theme`)

    const imports = stylesheet ? await stylesheetImports(p, adapters, stylesheet) : []

    if (stylesheet && imports.length === 0) fail(`no web adapter exports ${stylesheet}`)

    const fonts = themeFonts(css, fontCatalog, foundationCss)

    themes.push({
      colors: themeColors({ css, family, id, presets, readings, tokenDocument }),
      description: family.description,
      fonts,
      id,
      imports,
      kind: isPreset ? 'core-preset' : 'stylesheet-theme',
      label: family.label,
      native: nativeThemeEntries({
        compose,
        dioxus,
        focused,
        gpui,
        id,
        isPreset,
        reactNative,
        selfHostedFont: fonts.selfHosted,
        swift
      }),
      presetAttribute,
      stylesheet,
      themeAttribute
    })
  }

  // Every core preset, named stylesheet and native theme must be described by a docs family.
  const ids = new Set(themes.map(theme => theme.id))
  const expected = [
    ...Object.keys(presets),
    ...[...stylesheets.keys()].filter(path => path.startsWith('styles/themes/')).map(stemOf),
    ...reactNative.named.keys(),
    ...swift.named.map(lowerSymbol),
    ...compose.named.map(lowerSymbol),
    ...dioxus.keys(),
    ...gpui.keys()
  ]

  for (const id of expected) {
    if (!ids.has(id)) fail(`theme ${id} has no entry in apps/docs/src/data/site-themes.ts`)
  }

  const order = theme => (theme.kind === 'core-preset' ? 0 : 1)

  return themes.toSorted((left, right) => order(left) - order(right))
}

// --- Setup sources --------------------------------------------------------------------------

const readmeInstallPackages = (readme, label) => {
  const isAdd = line => line.startsWith('pnpm add ') && !line.startsWith('pnpm add -')

  const block = requireBlock(
    readme,
    '## Install',
    candidate => ['bash', 'sh'].includes(candidate.language) && candidate.code.split('\n').some(isAdd),
    `${label} pnpm add command`
  )

  return block.code.split('\n').find(isAdd).slice('pnpm add '.length).split(' ').filter(Boolean)
}

const npmPeers = (manifest, installed) =>
  Object.entries(manifest.peerDependencies ?? {}).map(([name, range]) => ({
    install: installed.includes(name),
    name,
    optional: Boolean(manifest.peerDependenciesMeta?.[name]?.optional),
    range
  }))

const requireExport = (manifest, key) => {
  if (!manifest.exports?.[key]) fail(`${manifest.name} no longer exports ${key}`)
}

const mostCommon = values => {
  const counts = new Map()

  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)

  const [winner] = [...counts.entries()].toSorted((left, right) => right[1] - left[1])

  if (!winner) fail('no values to choose from')

  return winner[0]
}

const parseQuotedArray = (source, identifier) => {
  const start = source.indexOf(`${identifier} = [`)

  if (start === -1) fail(`${identifier} was not found`)

  const end = source.indexOf(']', start)

  return source
    .slice(source.indexOf('[', start) + 1, end)
    .split(',')
    .map(value => value.trim().replaceAll("'", ''))
    .filter(Boolean)
}

const buildCli = async p => {
  const manifest = await readJson(p('packages/lumen/package.json'))
  const create = await readFile(p('packages/lumen/src/create.ts'), 'utf8')
  const cli = await readFile(p('packages/lumen/src/cli.ts'), 'utf8')
  const diagnostics = await readFile(p('packages/lumen/src/integration-diagnostics.ts'), 'utf8')

  if (manifest.bin?.lumen === undefined) fail('@santi020k/lumen no longer provides the lumen bin')
  if (!manifest.peerDependencies?.typescript) fail('@santi020k/lumen lacks its TypeScript compiler API peer')

  for (const text of ["case 'init':", "case 'create':", "case 'add':", '--dry-run', '--cwd <path>', '--theme <name>'])
    requireText(cli, text, 'packages/lumen/src/cli.ts')

  const signature = 'createLumenSetup = (framework: '
  const signatureStart = diagnostics.indexOf(signature)

  if (signatureStart === -1) fail('createLumenSetup signature was not found')

  const initFrameworks = diagnostics
    .slice(signatureStart + signature.length, diagnostics.indexOf(',', signatureStart))
    .split('|')
    .map(value => value.trim().replaceAll("'", ''))

  return {
    createFrameworks: parseQuotedArray(create, 'lumenCreateFrameworks'),
    createThemes: parseQuotedArray(create, 'lumenCreateThemes'),
    initFrameworks,
    packageName: manifest.name,
    typescriptPeer: manifest.peerDependencies.typescript,
    version: manifest.version
  }
}

const buildComponentStylesheets = async (p, componentNames) => {
  const manifest = await readJson(p('packages/core/styles/manifest.json'))
  const stylesheets = {}

  for (const name of componentNames) {
    const stylesheet = manifest[name]?.stylesheet

    if (typeof stylesheet !== 'string') fail(`packages/core/styles/manifest.json lacks a stylesheet for ${name}`)

    for (const adapter of ['packages/react', 'packages/elements']) {
      if (!(await exists(p(adapter, stylesheet)))) fail(`${adapter}/${stylesheet} is missing`)
    }

    stylesheets[name] = stylesheet
  }

  return stylesheets
}

const webStyles = (manifest, mode, notes) => {
  for (const key of ['./styles.css', './styles/foundation.css', './styles/components/*.css'])
    requireExport(manifest, key)

  return {
    componentPrefix: `${manifest.name}/styles/components/`,
    foundation: `${manifest.name}/styles/foundation.css`,
    full: `${manifest.name}/styles.css`,
    mode,
    notes
  }
}

const noStyles = (mode, notes) => ({ componentPrefix: null, foundation: null, full: null, mode, notes })

const nativeSetup = (nativeComponents, platform, packageName) =>
  mostCommon(
    nativeComponents.flatMap(component => {
      const implementation = component.implementations[platform]

      return implementation && implementation.packageName === packageName ? [implementation.setup] : []
    })
  )

const buildWebTargets = async (p, { components, packageVersions }) => {
  const targets = {}
  const labels = { astro: 'Astro', elements: 'Web Components', react: 'React' }

  for (const target of ['astro', 'react', 'elements']) {
    const directory = `packages/${target}`
    const manifest = await readJson(p(directory, 'package.json'))
    const readme = await readFile(p(directory, 'README.md'), 'utf8')
    const installed = readmeInstallPackages(readme, manifest.name)

    if (!installed.includes(manifest.name)) fail(`${directory}/README.md does not install ${manifest.name}`)

    const version = packageVersions[manifest.name]

    if (!version) fail(`meta.packageVersions lacks ${manifest.name}`)

    const details = components.map(component => component.frameworkDetails[target])

    let runtime

    if (target === 'astro') {
      requireExport(manifest, './runtime')

      const block = requireBlock(
        readme,
        '## Install',
        candidate => candidate.language === 'astro' && candidate.code.includes("from '@santi020k/lumen-astro/runtime'"),
        'Astro UIPrimitives example'
      )

      runtime = {
        code: { code: block.code, language: 'astro' },
        summary: mostCommon(
          details.flatMap(detail => (detail.behavior && !detail.behavior.runtimeBypass ? [detail.behavior.setup] : []))
        )
      }
    } else if (target === 'react') {
      requireExport(manifest, './hooks')

      runtime = {
        code: null,
        summary:
          'React has no global runtime: interactive components implement their behavior or pair with a hook from @santi020k/lumen-react (also exported from @santi020k/lumen-react/hooks). Do not mount Astro UIPrimitives.'
      }
    } else {
      requireExport(manifest, './define')
      requireText(readme, 'defineLumenElements([', `${directory}/README.md`)

      const importStatement = mostCommon(details.map(detail => detail.importStatement))
      const registration = mostCommon(details.flatMap(detail => (detail.registration ? [detail.registration] : [])))

      runtime = {
        code: { code: `${importStatement}\n\n${registration}`, language: 'ts' },
        summary: mostCommon(details.flatMap(detail => (detail.behavior ? [detail.behavior.setup] : [])))
      }
    }

    const styleNote =
      target === 'astro'
        ? firstSentence(
            requireParagraph(readme, '## Install', 'Astro components import their own styles', 'automatic style note')
          )
        : requireParagraph(readme, '## Install', 'Import the shared foundation once', 'selective style note')

    targets[target] = {
      docs: manifest.homepage,
      ecosystem: 'npm',
      installCommands: [],
      installNotes: [],
      installSnippets: [],
      label: labels[target],
      packages: [{ name: manifest.name, version }],
      peers: npmPeers(manifest, installed),
      requirements: [],
      runtime,
      styles: webStyles(manifest, target === 'astro' ? 'automatic' : 'selective', [styleNote])
    }
  }

  return targets
}

const buildDioxusTarget = async (p, releaseManifest) => {
  const readme = await readFile(p('packages/dioxus/README.md'), 'utf8')
  const cargo = await readFile(p('packages/dioxus/Cargo.toml'), 'utf8')
  const cargoLines = linesOf(cargo.slice(0, cargo.indexOf('\n[', cargo.indexOf('[package]') + 1)))

  const field = name => {
    const line = cargoLines.find(candidate => candidate.startsWith(`${name} = "`))

    if (!line) fail(`packages/dioxus/Cargo.toml lacks ${name}`)

    return line.slice(`${name} = "`.length, -1)
  }

  const name = field('name')
  const version = field('version')
  const dioxusLine = linesOf(cargo).find(line => line.startsWith('dioxus = { version = "'))

  if (!dioxusLine) fail('packages/dioxus/Cargo.toml lacks the dioxus dependency')

  const dioxusVersion = dioxusLine
    .slice('dioxus = { version = "'.length, dioxusLine.indexOf('"', 'dioxus = { version = "'.length))
    .split('.')
    .slice(0, 2)
    .join('.')

  if (releaseManifest.release?.dioxus?.version && releaseManifest.release.dioxus.version !== version)
    fail('registry/release-manifest.json and packages/dioxus/Cargo.toml disagree on the Dioxus version')

  const command = requireBlock(readme, '## Install', block => block.code.startsWith(`cargo add ${name}`), 'cargo add')
  const toml = requireBlock(readme, '## Install', block => block.language === 'toml', 'Cargo.toml snippet')

  requireText(toml.code, `${name} = "${version.split('.')[0]}.`, 'packages/dioxus/README.md Cargo.toml snippet')

  const quickStart = requireBlock(readme, '## Quick start', block => block.language === 'rust', 'quick start')

  for (const text of ['use lumen_dioxus::prelude::*;', 'LumenStyles {}', 'LumenTheme {'])
    requireText(quickStart.code, text, 'packages/dioxus/README.md quick start')

  const summary = requireParagraph(readme, '## Quick start', 'Render `LumenStyles` once', 'quick start summary')
  const renderers = firstSentence(requireParagraph(readme, '## Install', 'Pick the renderer', 'renderer guidance'))
  const embedded = requireParagraph(readme, '## Quick start', '`LumenStyles` embeds', 'stylesheet note')

  return {
    docs: field('homepage'),
    ecosystem: 'cargo',
    installCommands: [command.code.split('\n')[0]],
    installNotes: [renderers],
    installSnippets: [{ code: toml.code, language: 'toml' }],
    label: 'Dioxus',
    packages: [{ name, version }],
    peers: [],
    requirements: [
      `Rust ${field('rust-version')} or later`,
      `Dioxus ${dioxusVersion} in the app's own dioxus dependency`
    ],
    runtime: { code: { code: quickStart.code, language: 'rust' }, summary: summary.replace(/:$/, '.') },
    styles: noStyles('embedded', [embedded])
  }
}

// The first table in each section lists the controls, before any mode or keyboard tables.
const gpuiTable = (readme, heading) => {
  const controls = []

  for (const line of linesOf(markdownSection(readme, heading))) {
    if (!line.startsWith('| `')) {
      if (controls.length > 0) break

      continue
    }

    const cells = line.split('|').map(cell => cell.trim())
    const name = cells[1].slice(1, -1)
    const usage = cells.slice(2, -1).join(' — ')

    if (!name || !usage) fail(`Invalid GPUI control row under ${heading}`)
    controls.push({ name, usage })
  }

  if (controls.length === 0) fail(`Missing GPUI controls under ${heading}`)

  return controls
}

const buildGpuiDesktop = async (p, releaseManifest) => {
  const readme = await readFile(p('packages/gpui/README.md'), 'utf8')
  const source = await readFile(p('packages/gpui/src/lib.rs'), 'utf8')
  const { crate, version } = releaseManifest.release.gpui
  const toml = requireBlock(readme, '## Install', block => block.language === 'toml', 'GPUI dependencies')
  const usage = requireBlock(readme, '## Usage', block => block.language === 'rust', 'GPUI application')
  const controls = [
    ...gpuiTable(readme, '## Core controls in Lumen 7'),
    ...gpuiTable(readme, '## AI workbench widgets'),
    { name: 'LumenThemePicker', usage: 'Switch presets and light or dark mode.' },
    { name: 'MessageActions', usage: 'Handle copy, regenerate and feedback requests in on_action.' },
    { name: 'PromptSuggestions', usage: 'Use on_select to receive the original index, label and prompt.' },
    { name: 'SourceCitation', usage: 'Resolve the destination in the host application with on_open.' }
  ]
  const prelude = new Set(source.split('pub mod prelude {')[1]?.split(/[^a-zA-Z0-9_]+/))

  for (const { name } of controls) {
    if (!prelude.has(name)) fail(`Missing ${name} in the lumen-gpui prelude`)
  }

  requireText(toml.code, `${crate} = "${version.split('.')[0]}.`, 'GPUI dependencies')
  requireText(usage.code, 'lumen_gpui::init_with', 'GPUI application')

  return {
    controls,
    docs: firstDocsUrl(readme, 'GPUI README'),
    ecosystem: 'cargo',
    installCommands: [`cargo add ${crate}@${version}`],
    installNotes: [
      'Use these controls in a gpui-kit project. On GPUI Community Edition, use lumen-gpui-ce for the theme picker and AI widgets. It does not include the desktop controls.',
      requireParagraph(readme, '## Install', 'The `fonts` and `icons` features', 'GPUI features')
    ],
    installSnippets: [toml],
    label: 'GPUI desktop (lumen-gpui)',
    packages: [{ name: crate, version }],
    peers: [],
    requirements: [requireParagraph(readme, '## Install', 'Use stable Rust', 'GPUI toolchain')],
    runtime: {
      code: usage,
      summary:
        'Install LumenAssets and call lumen_gpui::init_with before opening windows. Await the open_window task or import gpui_kit::TaskExt and call .detach_and_log_err(cx).'
    },
    styles: noStyles('none', ['GPUI renders natively. The application initializes Lumen once.'])
  }
}

const buildGpuiTarget = async (p, releaseManifest) => {
  const readme = await readFile(p('packages/gpui-theme/README.md'), 'utf8')
  const cargo = await readFile(p('packages/gpui-theme/Cargo.toml'), 'utf8')
  const cargoLines = linesOf(cargo.slice(0, cargo.indexOf('\n[', cargo.indexOf('[package]') + 1)))

  const field = name => {
    const line = cargoLines.find(candidate => candidate.startsWith(`${name} = "`))

    if (!line) fail(`packages/gpui-theme/Cargo.toml lacks ${name}`)

    return line.slice(`${name} = "`.length, -1)
  }

  const name = field('name')
  const version = field('version')

  if (releaseManifest.release?.gpuiTheme?.version && releaseManifest.release.gpuiTheme.version !== version) {
    fail('registry/release-manifest.json and packages/gpui-theme/Cargo.toml disagree on the GPUI theme version')
  }

  const command = requireBlock(readme, '## Install', block => block.code.startsWith(`cargo add ${name}`), 'cargo add')
  const toml = requireBlock(readme, '## Install', block => block.language === 'toml', 'Cargo.toml snippet')
  const usage = requireBlock(
    readme,
    '## Usage with `gpui-kit` / `gpui-component`',
    block => block.language === 'rust',
    'gpui-kit usage snippet'
  )

  requireText(toml.code, `${name} = "${version.split('.')[0]}.`, 'packages/gpui-theme/README.md Cargo.toml snippet')
  requireText(usage.code, 'preset.theme_set_json()', 'packages/gpui-theme/README.md usage snippet')

  const gpuiReadme = await readFile(p('packages/gpui/README.md'), 'utf8')
  const gpuiToml = requireBlock(gpuiReadme, '## Install', block => block.language === 'toml', 'GPUI Cargo.toml snippet')
  const kit = linesOf(gpuiToml.code).find(line => line.startsWith('gpui-kit = "'))

  if (!kit) fail('packages/gpui/README.md Cargo.toml snippet lacks the gpui-kit version')

  const kitVersion = kit.slice('gpui-kit = "'.length, -1)
  const gpuiVersion = releaseManifest.release.gpui.version.split('.').slice(0, 2).join('.')
  const ceVersion = releaseManifest.release.gpuiCe.version.split('.').slice(0, 2).join('.')

  return {
    docs: field('homepage'),
    ecosystem: 'cargo',
    installCommands: [command.code.split('\n')[0]],
    installNotes: [
      'Zero required runtime dependencies. Enable optional `fonts` for bundled OFL variable TrueType faces and `icons` for Lucide SVG assets.',
      'Pair with `gpui-kit` / `gpui-component` for desktop widgets, or use `LumenColor::to_u32_rgb()` / `to_hsla()` directly in raw GPUI.',
      `For desktop controls, live themes and AI widgets, pair \`lumen-gpui\` ${gpuiVersion} with \`gpui-kit\` ${kitVersion}. Pass components such as Button or Tree to lumen_get_setup for the desktop setup. Await the open_window task or import gpui_kit::TaskExt and call .detach_and_log_err(cx).`,
      'GPUI Community Edition (`gpui-ce`) uses different types from Zed’s `gpui` 0.3. Use the tokens, fonts and icons directly for plain CE elements.',
      `For gpui-ce 0.3 apps, the companion \`lumen-gpui-ce\` crate adds the same init, live theme switching, LumenThemePicker, and AI workbench widgets without gpui-component. With Rust 1.95 or later, use \`lumen-gpui-ce = "${ceVersion}"\` next to \`gpui = { package = "gpui-ce", version = "0.3" }\`.`
    ],
    installSnippets: [{ code: toml.code, language: 'toml' }],
    label: 'GPUI (lumen-gpui-theme)',
    packages: [{ name, version }],
    peers: [],
    requirements: [
      `Rust ${field('rust-version')} or later`,
      'GPUI, gpui-ce, or gpui-kit / gpui-component in the application'
    ],
    runtime: {
      code: { code: usage.code, language: 'rust' },
      summary:
        'Deserialize any preset ThemeSet JSON into gpui-component Theme::update, register optional bundled fonts, or read typed LumenColor tokens directly in raw GPUI.'
    },
    styles: noStyles('none', [
      'GPUI renders directly on the GPU without CSS; lumen-gpui-theme supplies 100+ gpui-component color tokens, Zed-compatible syntax highlighting, and runtime custom palettes.'
    ])
  }
}

const buildNativeTargets = async (p, { androidRequirement, nativeComponents, packageVersions }) => {
  const rnManifest = await readJson(p('packages/react-native/package.json'))
  const rnReadme = await readFile(p('packages/react-native/README.md'), 'utf8')
  const rnInstalled = readmeInstallPackages(rnReadme, rnManifest.name)
  const rnUsage = requireBlock(rnReadme, '## Usage', block => block.language === 'tsx', 'React Native usage')
  const harmonyReadme = await readFile(p('docs/harmonyos.md'), 'utf8')
  const harmonyPlayground = await readFile(p('apps/playground-harmony/README.md'), 'utf8')

  requireText(rnUsage.code, '<LumenProvider', 'packages/react-native/README.md usage')
  requireText(harmonyReadme, '## Versions', 'HarmonyOS preview version tuple')
  requireText(harmonyReadme, '@react-native-oh/react-native-harmony', 'HarmonyOS preview dependency')
  requireText(harmonyPlayground, 'expo-font', 'HarmonyOS preview font adapter')

  const swiftReadme = await readFile(p('packages/swift/README.md'), 'utf8')
  const swiftPackage = await readFile(p('Package.swift'), 'utf8')
  const swiftVersion = packageVersions.LumenUI
  const swiftInstall = requireBlock(
    swiftReadme,
    '## Install',
    block => block.language === 'swift',
    'Package.swift snippet'
  )
  const swiftUsage = requireBlock(swiftReadme, '## Usage', block => block.language === 'swift', 'SwiftUI usage')

  requireText(swiftInstall.code, `"${swiftVersion}"`, 'packages/swift/README.md install snippet')
  requireText(swiftInstall.code, '.product(name: "LumenUI"', 'packages/swift/README.md install snippet')
  requireText(swiftPackage, '.library(name: "LumenUI"', 'Package.swift')

  const swiftToolsLine = swiftPackage.split('\n')[0] ?? ''
  const swiftPlatforms = linesOf(swiftPackage)
    .filter(line => line.startsWith('.') && line.includes('(.v'))
    .map(line => `${line.slice(1, line.indexOf('('))} ${line.slice(line.indexOf('(.v') + 3, line.indexOf(')'))}`)

  const composeReadme = await readFile(p('packages/compose/README.md'), 'utf8')
  const composeBuild = await readFile(p('packages/compose/build.gradle.kts'), 'utf8')
  const composeVersion = packageVersions['com.santi020k:lumen-compose']
  const composeInstall = requireBlock(
    composeReadme,
    '## Install',
    block => block.language === 'kotlin',
    'Gradle snippet'
  )
  const composeUsage = requireBlock(composeReadme, '## Usage', block => block.language === 'kotlin', 'Compose usage')
  const minSdkLine = linesOf(composeBuild).find(line => line.startsWith('minSdk = '))

  requireText(composeInstall.code, `com.santi020k:lumen-compose:${composeVersion}`, 'packages/compose/README.md')

  if (!minSdkLine) fail('packages/compose/build.gradle.kts lacks minSdk')

  if (!swiftToolsLine.startsWith('// swift-tools-version: ')) fail('Package.swift lacks swift-tools-version')

  return {
    compose: {
      docs: firstDocsUrl(composeReadme, 'packages/compose/README.md'),
      ecosystem: 'gradle',
      installCommands: [],
      installNotes: [
        requireParagraph(composeReadme, '## Install', 'Add Maven Central', 'Gradle guidance').replace(/:$/, '.')
      ],
      installSnippets: [{ code: composeInstall.code, language: 'kotlin' }],
      label: 'Jetpack Compose',
      packages: [{ name: 'com.santi020k:lumen-compose', version: composeVersion }],
      peers: [],
      requirements: [`Android minSdk ${minSdkLine.slice('minSdk = '.length)}`, androidRequirement],
      runtime: {
        code: { code: composeUsage.code, language: 'kotlin' },
        summary: nativeSetup(nativeComponents, 'compose', 'com.santi020k:lumen-compose')
      },
      styles: noStyles('none', [])
    },
    'react-native': {
      docs: rnManifest.homepage,
      ecosystem: 'npm',
      installCommands: [],
      installNotes: [
        'HarmonyOS uses the separate pinned React Native for OpenHarmony (RNOH) preview, not the ArkUI pilot. Read https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md and https://github.com/santi020k/lumen/blob/main/apps/playground-harmony/README.md before applying the generic install and runtime snippets.',
        'For HarmonyOS, preserve the documented React Native/RNOH/CLI and SVG, Safe Area Context, and date-picker port versions as one tuple. Preserve Metro aliases and native font registration; do not apply generic Expo setup or upgrade the ports independently.'
      ],
      installSnippets: [],
      label: 'React Native',
      packages: [{ name: rnManifest.name, version: packageVersions[rnManifest.name] }],
      peers: npmPeers(rnManifest, rnInstalled),
      requirements: [],
      runtime: {
        code: { code: rnUsage.code, language: 'tsx' },
        summary: nativeSetup(nativeComponents, 'react-native', rnManifest.name)
      },
      styles: noStyles('none', [])
    },
    swiftui: {
      docs: firstDocsUrl(swiftReadme, 'packages/swift/README.md'),
      ecosystem: 'swiftpm',
      installCommands: [],
      installNotes: [requireParagraph(swiftReadme, '## Install', 'In Xcode', 'Xcode guidance')],
      installSnippets: [{ code: swiftInstall.code, language: 'swift' }],
      label: 'SwiftUI',
      packages: [{ name: 'LumenUI', version: swiftVersion }],
      peers: [],
      requirements: [
        `Swift tools ${swiftToolsLine.slice('// swift-tools-version: '.length).trim()}`,
        swiftPlatforms.join(', ')
      ],
      runtime: {
        code: { code: swiftUsage.code, language: 'swift' },
        summary: nativeSetup(nativeComponents, 'swiftui', 'LumenUI')
      },
      styles: noStyles('none', [])
    }
  }
}

// The ArkUI pilot ships separately. Its public version can lag behind the workspace API.
export const arkuiRegistryCommand = readme =>
  requireBlock(
    readme,
    '## Install',
    block => block.language === 'bash' && /^ohpm install @santi020k\/lumen-arkui@\d+\.\d+\.\d+$/u.test(block.code),
    'published ArkUI pilot command'
  ).code

const buildFocusedTargets = async (p, { androidRequirement, nativeComponents, packageVersions }, native) => {
  const arkReadme = await readFile(p('packages/arkui/README.md'), 'utf8')
  const arkManifest = await readFile(p('packages/arkui/oh-package.json5'), 'utf8')
  const arkWorkspace = await readJson(p('packages/arkui/package.json'))
  const registryInstall = arkuiRegistryCommand(arkReadme)
  const published = registryInstall === `ohpm install ${arkWorkspace.name}@${arkWorkspace.version}`
  const arkInstall = requireBlock(
    arkReadme,
    '## Install',
    block => block.language === 'json5',
    'ArkUI source dependency'
  )
  const arkUsage = requireBlock(arkReadme, '## Usage', block => block.language === 'ts', 'ArkUI application usage')
  const arkMinimum = requireParagraph(arkReadme, '## Install', 'The minimum is', 'HarmonyOS minimum')
  const arkDocs = 'https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md'

  requireText(arkReadme, arkDocs, 'ArkUI documentation link')
  requireText(arkReadme, 'Then run `ohpm install`.', 'ArkUI installation')
  requireText(arkManifest, `"version": "${arkWorkspace.version}"`, 'ArkUI source module version')
  requireText(arkInstall.code, 'file:../path/to/lumen/packages/arkui', 'ArkUI source dependency')
  requireText(arkUsage.code, 'LumenTheme()', 'ArkUI application usage')

  const widgetReadme = await readFile(p('packages/swift-widget/README.md'), 'utf8')
  const swiftPackage = await readFile(p('Package.swift'), 'utf8')
  const widgetUsage = requireBlock(widgetReadme, '## Usage', block => block.language === 'swift', 'WidgetKit usage')
  const widgetInstall = native.swiftui.installSnippets.map(snippet => ({
    ...snippet,
    code: snippet.code.replaceAll('.product(name: "LumenUI",', '.product(name: "LumenWidgetUI",')
  }))

  requireText(swiftPackage, '.library(name: "LumenWidgetUI"', 'Swift package products')
  requireText(widgetUsage.code, 'import LumenWidgetUI', 'WidgetKit usage')

  const wearReadme = await readFile(p('packages/compose/wear/README.md'), 'utf8')
  const wearBuild = await readFile(p('packages/compose/wear/build.gradle.kts'), 'utf8')
  const wearInstall = requireBlock(wearReadme, '## Install', block => block.language === 'kotlin', 'Wear artifact')
  const wearUsage = requireBlock(wearReadme, '## Usage', block => block.language === 'kotlin', 'Wear usage')
  const existingWearImports = new Set(linesOf(wearUsage.code).filter(line => line.startsWith('import ')))
  const wearImports = [
    'LumenWearTheme',
    'LumenWearProgressRing',
    'LumenWearActionButton',
    'LumenWearTone',
    'LumenIcon',
    'LumenIconName',
    'LumenNamedThemes'
  ]
    .filter(symbol => new RegExp(`\\b${symbol}\\b`, 'u').test(wearUsage.code))
    .map(symbol => `import com.santi020k.lumen.${symbol}`)
    .filter(line => !existingWearImports.has(line))
    .join('\n')
  const wearMinSdk = linesOf(wearBuild).find(line => line.startsWith('minSdk = '))
  const wearPackage = 'com.santi020k:lumen-compose-wear'

  requireText(wearInstall.code, `${wearPackage}:${packageVersions[wearPackage]}`, 'Wear artifact version')
  requireText(wearUsage.code, 'LumenWearTheme {', 'Wear usage')
  if (!wearMinSdk) fail('Wear build lacks minSdk')

  return {
    harmonyos: {
      docs: arkDocs,
      ecosystem: 'ohpm',
      installCommands: [published ? registryInstall : 'ohpm install'],
      installNotes: published
        ? ['Run the command in the consuming module. The ArkUI package remains a pilot.']
        : [
            `For this catalog's ${arkWorkspace.version} APIs, pin a matching Lumen checkout and add the file dependency below to the consuming module's oh-package.json5 before running ohpm install.`,
            `For the published pilot, run \`${registryInstall}\` instead and use that version's API. npm does not distribute ArkUI.`
          ],
      installSnippets: published ? [] : [{ code: arkInstall.code, language: 'json5' }],
      label: 'HarmonyOS ArkUI (pilot)',
      packages: [{ name: '@santi020k/lumen-arkui', version: arkWorkspace.version }],
      peers: [],
      requirements: [
        firstSentence(arkMinimum),
        'DevEco Studio and the consuming application SDK; device rendering and accessibility need separate verification.'
      ],
      runtime: {
        code: { code: arkUsage.code, language: 'arkts' },
        summary: nativeSetup(nativeComponents, 'harmonyos', '@santi020k/lumen-arkui')
      },
      styles: noStyles('none', [])
    },
    widgetkit: {
      docs: firstDocsUrl(widgetReadme, 'WidgetKit README'),
      ecosystem: 'swiftpm',
      installCommands: [],
      installNotes: [
        requireParagraph(widgetReadme, '## Install', 'Use Swift Package Manager', 'WidgetKit installation')
      ],
      installSnippets: widgetInstall,
      label: 'WidgetKit',
      packages: [{ name: 'LumenWidgetUI', version: packageVersions.LumenWidgetUI }],
      peers: [],
      requirements: [
        ...native.swiftui.requirements.slice(0, 1),
        'An iOS, macOS, or watchOS widget extension; tvOS and visionOS are not part of the WidgetKit contract.'
      ],
      runtime: {
        code: { code: widgetUsage.code, language: 'swift' },
        summary: nativeSetup(nativeComponents, 'swiftui', 'LumenWidgetUI')
      },
      styles: noStyles('none', ['WidgetKit handles rendering modes; no LumenUI application theme is required.'])
    },
    wearos: {
      docs: firstDocsUrl(wearReadme, 'Wear README'),
      ecosystem: 'gradle',
      installCommands: [],
      installNotes: [
        ...native.compose.installNotes,
        'Use the dedicated Wear artifact with the application-selected Wear Compose Material version.'
      ],
      installSnippets: [{ code: wearInstall.code, language: 'kotlin' }],
      label: 'Wear OS',
      packages: [{ name: wearPackage, version: packageVersions[wearPackage] }],
      peers: [],
      requirements: [`Wear OS minSdk ${wearMinSdk.slice('minSdk = '.length)}`, androidRequirement],
      runtime: {
        code: {
          code: `${wearImports}\n\n${wearUsage.code}`,
          language: 'kotlin'
        },
        summary: nativeSetup(nativeComponents, 'compose', wearPackage)
      },
      styles: noStyles('none', [])
    }
  }
}

export const buildSetup = async ({
  components,
  compileSdk,
  nativeComponents,
  packageVersions,
  releaseManifest,
  repoRoot
}) => {
  const p = (...parts) => join(repoRoot, ...parts)

  for (const name of [
    '@santi020k/lumen-react-native',
    'LumenUI',
    'com.santi020k:lumen-compose',
    'LumenWidgetUI',
    'com.santi020k:lumen-compose-wear'
  ]) {
    if (!packageVersions[name]) fail(`meta.packageVersions lacks ${name}`)
  }

  const web = await buildWebTargets(p, { components, packageVersions })
  const nativeInputs = {
    androidRequirement: `Android compileSdk ${compileSdk} or newer`,
    nativeComponents,
    packageVersions
  }
  const native = await buildNativeTargets(p, nativeInputs)
  const focused = await buildFocusedTargets(p, nativeInputs, native)

  return {
    cli: await buildCli(p),
    componentStylesheets: await buildComponentStylesheets(
      p,
      components.map(component => component.name)
    ),
    gpuiDesktop: await buildGpuiDesktop(p, releaseManifest),
    targets: {
      astro: web.astro,
      react: web.react,
      elements: web.elements,
      dioxus: await buildDioxusTarget(p, releaseManifest),
      gpui: await buildGpuiTarget(p, releaseManifest),
      'react-native': native['react-native'],
      swiftui: native.swiftui,
      compose: native.compose,
      harmonyos: focused.harmonyos,
      widgetkit: focused.widgetkit,
      wearos: focused.wearos
    }
  }
}
