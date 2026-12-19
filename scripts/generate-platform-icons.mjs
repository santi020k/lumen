import { mkdir, readdir, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'

import { normalizeCoreSvgPathData } from './core-svg-path.mjs'
import { formatGenerated } from './format-generated.mjs'
import { lucideRenamedIcons } from './lib/lucide-renamed-icons.mjs'

const repositoryRoot = resolve(import.meta.dirname, '..')
const catalogPath = join(repositoryRoot, 'icons/lumen.icons.json')
const noticesPath = join(repositoryRoot, 'icons/THIRD_PARTY_NOTICES.md')
const reactNativePath = join(repositoryRoot, 'packages/react-native/src/icons.generated.tsx')
const nativeIconDictionaryPath = join(repositoryRoot, 'icons/native-icon-words.generated.txt')
const reactNativeGraphicsPath = join(repositoryRoot, 'packages/react-native/src/static-icons')
const reactNativeGraphicExportsPath = join(repositoryRoot, 'packages/react-native/src/static-icon-exports.generated.ts')
const swiftPath = join(repositoryRoot, 'packages/swift/Sources/LumenIcons/Icons.generated.swift')

const swiftAssetsPath = join(repositoryRoot, 'packages/swift/Sources/LumenIcons/Resources/LumenIcons.xcassets')

const composeRoot = join(repositoryRoot, 'packages/compose')
const composeKotlin = 'src/main/kotlin/com/santi020k/lumen'
const composeIconsPath = join(composeRoot, 'icons', composeKotlin, 'LumenIcons.generated.kt')
const composeIconCatalogPath = join(composeRoot, 'icons', composeKotlin, 'LumenIconCatalog.generated.kt')
const composeDrawablesPath = join(composeRoot, 'icons/src/main/res/drawable')

// Compose modules other than lumen-compose-icons draw only these icons, from their own drawables,
// so an app that uses none of the catalog ships none of it. Add a name here before a component
// draws a new icon. Every Compose artifact shares the com.santi020k.lumen Kotlin package.
const composeChromeSets = [
  {
    drawables: join(composeRoot, 'src/main/res/drawable'),
    kotlin: join(composeRoot, composeKotlin, 'LumenChromeIcons.generated.kt'),
    names: [
      'arrow-down',
      'arrow-up',
      'calendar',
      'check',
      'chevron-down',
      'chevron-left',
      'chevron-right',
      'chevron-up',
      'chevrons-left-right',
      'chevrons-up-down',
      'circle',
      'circle-check',
      'circle-exclamation-point',
      'clock',
      'copy',
      'ellipsis',
      'eye',
      'eye-off',
      'file',
      'globe',
      'grip-vertical',
      'image-off',
      'info',
      'languages',
      'list-filter',
      'minus',
      'moon',
      'octagon-x',
      'plus',
      'rotate-ccw',
      'search',
      'share-2',
      'sparkle',
      'sun',
      'thumbs-down',
      'thumbs-up',
      'triangle-exclamation-point',
      'x'
    ],
    objectName: 'LumenChromeIcons',
    prefix: 'lumen_chrome_',
    resourceImport: undefined,
    summary: "The icons the foundation's own components draw. Apps take icons from LumenIcons."
  },
  {
    drawables: join(composeRoot, 'phone/src/main/res/drawable'),
    kotlin: join(composeRoot, 'phone', composeKotlin, 'LumenPhoneIcons.generated.kt'),
    names: ['check', 'chevron-down'],
    objectName: 'LumenPhoneIcons',
    prefix: 'lumen_phone_',
    resourceImport: 'com.santi020k.lumen.phone.R',
    summary: 'The icons the phone input draws, without the catalog.'
  },
  {
    drawables: join(composeRoot, 'wear/src/main/res/drawable'),
    kotlin: join(composeRoot, 'wear/src/main/kotlin/com/santi020k/lumen/wear/LumenWearIcons.generated.kt'),
    names: ['minus', 'plus'],
    objectName: 'LumenWearIcons',
    prefix: 'lumen_wear_',
    resourceImport: 'com.santi020k.lumen.wear.R',
    summary: 'The icons the Wear components draw, without the catalog.'
  }
]
const arkUIIconsPath = join(repositoryRoot, 'packages/arkui/src/main/ets/icons')

const packageNoticePaths = [
  join(repositoryRoot, 'packages/react-native/THIRD_PARTY_NOTICES.md'),
  join(repositoryRoot, 'packages/swift/THIRD_PARTY_NOTICES.md'),
  join(repositoryRoot, 'packages/compose/THIRD_PARTY_NOTICES.md'),
  join(repositoryRoot, 'packages/arkui/THIRD_PARTY_NOTICES.md'),
  // Each Compose artifact that ships icon drawables carries the notice under its own path, so an
  // app that depends on several of them has no duplicate Java resource.
  join(repositoryRoot, 'packages/compose/src/main/resources/META-INF/THIRD_PARTY_NOTICES.md'),
  join(repositoryRoot, 'packages/compose/icons/src/main/resources/META-INF/lumen-compose-icons/THIRD_PARTY_NOTICES.md'),
  join(repositoryRoot, 'packages/compose/phone/src/main/resources/META-INF/lumen-compose-phone/THIRD_PARTY_NOTICES.md'),
  join(repositoryRoot, 'packages/compose/wear/src/main/resources/META-INF/lumen-compose-wear/THIRD_PARTY_NOTICES.md')
]

const checkOnly = process.argv.includes('--check')

const requiredRecord = (value, path) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`Expected an object at ${path}.`)
  }

  return value
}

const requiredString = (value, path) => {
  if (typeof value !== 'string' || value.length === 0) {
    throw new TypeError(`Expected a non-empty string at ${path}.`)
  }

  return value
}

const validateInterfacePack = pack => {
  if (pack.name !== 'interface' || pack.source !== 'lucide' || pack.selection !== 'all') {
    throw new Error('The interface pack must include the complete Lucide catalog.')
  }
}

const validateBrandPack = pack => {
  if (
    pack.name !== 'brand' ||
    pack.source !== 'font-awesome-free-brands' ||
    pack.prefix !== 'brand' ||
    pack.selection !== 'all'
  ) {
    throw new Error('The brand pack must include the complete Font Awesome Free Brands catalog.')
  }
}

const readCatalog = async () => {
  const catalog = requiredRecord(JSON.parse(await readFile(catalogPath, 'utf8')), 'catalog')

  if (catalog.schemaVersion !== 2) throw new Error('Unsupported icon catalog schema version.')

  if (!Array.isArray(catalog.packs) || catalog.packs.length !== 2) {
    throw new Error('The icon catalog must contain the interface and brand packs.')
  }

  const interfacePack = requiredRecord(catalog.packs[0], 'packs.0')
  const brandPack = requiredRecord(catalog.packs[1], 'packs.1')

  validateInterfacePack(interfacePack)

  validateBrandPack(brandPack)

  if ('aliases' in interfacePack || 'aliases' in brandPack) {
    throw new Error('Icon catalog aliases were removed in Lumen 6; use canonical icon names.')
  }
}

const toCamelCase = value => value.replaceAll(/[-:]([a-z0-9])/g, (_, character) => character.toUpperCase())

const safeCamelCase = value => {
  const camelCase = toCamelCase(value)

  return /^[0-9]/.test(camelCase) ? `icon${camelCase}` : camelCase
}

const swiftKeywords = new Set(['import', 'repeat', 'subscript'])

const swiftIdentifier = value => {
  const identifier = safeCamelCase(value)

  return swiftKeywords.has(identifier) ? `\`${identifier}\`` : identifier
}

const toPascalCase = value => {
  const camelCase = safeCamelCase(value)

  return `${camelCase.slice(0, 1).toUpperCase()}${camelCase.slice(1)}`
}

const toResourceName = value => value.replaceAll(/[-:]/g, '_')

const xmlEscape = value =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const svgAttributeName = value => value.replaceAll(/[A-Z]/g, character => `-${character.toLowerCase()}`)

const svgAttribution = source =>
  source === 'font-awesome-free-brands'
    ? '<!-- Font Awesome Free Brands: CC BY 4.0; converted by Lumen. -->'
    : '<!-- Lucide Icons: ISC License; converted by Lumen. -->'

// Xcode's CoreSVG parser rejects compact, spec-valid arc flags. The normalizer
// preserves ordinary path data exactly, so apply it to every generated path
// rather than maintaining an icon-name allowlist as upstream artwork evolves.
const renderSvgNode = ([tagName, rawAttributes]) => {
  const attributes = Object.entries(rawAttributes)
    .filter(([name]) => name !== 'key')
    .map(([name, value]) => {
      const normalizedValue = name === 'd' ? normalizeCoreSvgPathData(String(value)) : String(value)

      return `${svgAttributeName(name)}="${xmlEscape(normalizedValue)}"`
    })
    .join(' ')

  return `  <${tagName}${attributes ? ` ${attributes}` : ''} />`
}

const iconViewport = icon => {
  const dimension = Math.max(icon.width, icon.height)

  return {
    dimension,
    minX: (icon.width - dimension) / 2,
    minY: (icon.height - dimension) / 2,
    translateX: (dimension - icon.width) / 2,
    translateY: (dimension - icon.height) / 2
  }
}

const renderSvg = icon => {
  const viewport = iconViewport(icon)
  const fill = icon.style === 'fill' ? '#000000' : 'none'
  const stroke = icon.style === 'stroke' ? '#000000' : 'none'

  return `<?xml version="1.0" encoding="UTF-8"?>
${svgAttribution(icon.source)}
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="${viewport.minX} ${viewport.minY} ${viewport.dimension} ${viewport.dimension}" color="#000000" fill="${fill}" stroke="${stroke}" stroke-width="${icon.style === 'stroke' ? '2' : '0'}" stroke-linecap="round" stroke-linejoin="round">
${icon.node.map(renderSvgNode).join('\n')}
</svg>
`
}

const number = value => Number.parseFloat(value)
const pointList = value =>
  value
    .trim()
    .split(/[\s,]+/)
    .map(number)
const coordinate = value => String(value)

const renderOvalPath = (attributes, radiusXName, radiusYName) => {
  const centerX = number(attributes.cx)
  const centerY = number(attributes.cy)
  const radiusX = number(attributes[radiusXName])
  const radiusY = number(attributes[radiusYName])

  return (
    `M${coordinate(centerX - radiusX)} ${coordinate(centerY)}` +
    `a${radiusX} ${radiusY} 0 1 0 ${radiusX * 2} 0` +
    `a${radiusX} ${radiusY} 0 1 0 ${radiusX * -2} 0`
  )
}

const renderPointPath = (attributes, closed) => {
  const points = pointList(attributes.points)

  if (points.length < 4 || points.length % 2 !== 0) {
    throw new Error('Invalid vector point list.')
  }

  const path = [`M${points[0]} ${points[1]}`]

  for (let index = 2; index < points.length; index += 2) {
    path.push(`L${points[index]} ${points[index + 1]}`)
  }

  if (closed) path.push('Z')

  return path.join('')
}

const renderRectanglePath = attributes => {
  const x = number(attributes.x ?? '0')
  const y = number(attributes.y ?? '0')
  const width = number(attributes.width)
  const height = number(attributes.height)
  const radiusX = number(attributes.rx ?? attributes.ry ?? '0')
  const radiusY = number(attributes.ry ?? attributes.rx ?? '0')

  if (radiusX === 0 && radiusY === 0) {
    return `M${x} ${y}h${width}v${height}h${-width}Z`
  }

  return (
    `M${x + radiusX} ${y}h${width - radiusX * 2}` +
    `a${radiusX} ${radiusY} 0 0 1 ${radiusX} ${radiusY}` +
    `v${height - radiusY * 2}` +
    `a${radiusX} ${radiusY} 0 0 1 ${-radiusX} ${radiusY}` +
    `h${-(width - radiusX * 2)}` +
    `a${radiusX} ${radiusY} 0 0 1 ${-radiusX} ${-radiusY}` +
    `v${-(height - radiusY * 2)}` +
    `a${radiusX} ${radiusY} 0 0 1 ${radiusX} ${-radiusY}Z`
  )
}

const vectorPathRenderers = {
  circle: attributes => renderOvalPath(attributes, 'r', 'r'),
  ellipse: attributes => renderOvalPath(attributes, 'rx', 'ry'),
  line: attributes => `M${attributes.x1} ${attributes.y1}L${attributes.x2} ${attributes.y2}`,
  path: attributes => requiredString(attributes.d, 'icon.path.d'),
  polygon: attributes => renderPointPath(attributes, true),
  polyline: attributes => renderPointPath(attributes, false),
  rect: renderRectanglePath
}

const vectorPathData = ([tagName, attributes]) => {
  const renderer = vectorPathRenderers[tagName]

  if (!renderer) throw new Error(`Unsupported icon SVG node: ${tagName}.`)

  return renderer(attributes)
}

const renderVectorPath = (icon, node) => {
  const [, attributes] = node

  const fillColor =
    icon.style === 'fill' || attributes.fill === 'currentColor' ? '#FF000000' : '@android:color/transparent'

  if (icon.style === 'fill') {
    return `        <path
            android:fillColor="${fillColor}"
            android:pathData="${xmlEscape(vectorPathData(node))}" />`
  }

  return `        <path
            android:fillColor="${fillColor}"
            android:pathData="${xmlEscape(vectorPathData(node))}"
            android:strokeColor="#FF000000"
            android:strokeLineCap="round"
            android:strokeLineJoin="round"
            android:strokeWidth="2" />`
}

const renderVectorDrawable = icon => {
  const viewport = iconViewport(icon)
  const paths = icon.node.map(node => renderVectorPath(icon, node)).join('\n')

  const preservesComplexBrandPath =
    icon.style === 'fill' &&
    icon.node.some(([, attributes]) => typeof attributes.d === 'string' && attributes.d.length > 3_000)

  const translatedPaths =
    viewport.translateX === 0 && viewport.translateY === 0
      ? paths
      : `    <group
        android:translateX="${viewport.translateX}"
        android:translateY="${viewport.translateY}">
${paths}
    </group>`

  return `<?xml version="1.0" encoding="utf-8"?>
${svgAttribution(icon.source)}
<vector xmlns:android="http://schemas.android.com/apk/res/android"${preservesComplexBrandPath ? '\n    xmlns:tools="http://schemas.android.com/tools"' : ''}
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="${viewport.dimension}"
    android:viewportHeight="${viewport.dimension}"${preservesComplexBrandPath ? '\n    tools:ignore="VectorPath"' : ''}>
${translatedPaths}
</vector>
`
}

const reactNativeElement = value => `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`

const reactNativeAttribute = value => value.replaceAll(/-([a-z])/g, (_, character) => character.toUpperCase())

const renderReactNativeNode = ([tagName, rawAttributes]) => {
  const attributes = Object.entries(rawAttributes)
    .filter(([name]) => name !== 'key')
    .map(([name, value]) => {
      const attributeName = reactNativeAttribute(name)

      return value === 'currentColor' ? `${attributeName}={color}` : `${attributeName}=${JSON.stringify(String(value))}`
    })
    .join(' ')

  return `      <${reactNativeElement(tagName)}${attributes ? ` ${attributes}` : ''} />`
}

const generatedHeader = `/* This file is generated by scripts/generate-platform-icons.mjs.
 * Lucide artwork: ISC; Font Awesome brand artwork: CC BY 4.0.
 * See THIRD_PARTY_NOTICES.md for attribution and license terms.
 */`

const generateReactNativeComponent = icon => {
  const componentName = `Lumen${toPascalCase(icon.publicName)}IconGraphic`
  const viewport = iconViewport(icon)

  return `const ${componentName} = ({
  color = 'currentColor',
  size = 24,
  strokeWidth = 2
}: LumenIconGraphicProps): ReactElement => (
  <Svg
    fill={${icon.style === 'fill' ? 'color' : "'none'"}}
    focusable={false}
    height={size}
    stroke={${icon.style === 'stroke' ? 'color' : "'none'"}}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={${icon.style === 'stroke' ? 'strokeWidth' : '0'}}
    viewBox="${viewport.minX} ${viewport.minY} ${viewport.dimension} ${viewport.dimension}"
    width={size}
  >
${icon.node.map(renderReactNativeNode).join('\n')}
  </Svg>
)`
}

const graphicSlug = icon => icon.publicName.replace(':', '-')

const reactNativeComponentName = name => `Lumen${toPascalCase(name)}IconGraphic`

const generateReactNativeGraphic = icon => {
  // A name kept after Lucide renamed the icon exports the graphic of the new name.
  if (icon.renamedTo) {
    return `${generatedHeader}

export { ${reactNativeComponentName(icon.renamedTo)} as ${reactNativeComponentName(icon.publicName)} } from './${icon.renamedTo}.generated.js'
`
  }

  const elements = [...new Set(icon.node.map(([tagName]) => reactNativeElement(tagName)))].sort()
  const componentName = `Lumen${toPascalCase(icon.publicName)}IconGraphic`

  return `${generatedHeader}

import type { ReactElement } from 'react'
import { ${[...elements, 'Svg'].join(', ')} } from 'react-native-svg'

import type { LumenIconGraphicProps } from '../icon-primitives.js'

${generateReactNativeComponent(icon)}

export { ${componentName} }
`
}

const generateReactNative = icons => {
  const elementImports = [...new Set(icons.flatMap(icon => icon.node.map(([tagName]) => reactNativeElement(tagName))))]
    .sort()
    .join(',\n  ')

  const components = icons
    .filter(icon => !icon.renamedTo)
    .map(generateReactNativeComponent)
    .join('\n\n')

  const entries = icons
    .map(icon => `  '${icon.publicName}': ${reactNativeComponentName(icon.renamedTo ?? icon.publicName)}`)
    .join(',\n')

  return `${generatedHeader}

import type { ReactElement } from 'react'
import {
  ${elementImports},
  Svg
} from 'react-native-svg'

import type { LumenIconGraphic, LumenIconGraphicProps } from './icon-primitives.js'

${components}

export const lumenIcons = {
${entries}
} as const satisfies Readonly<Record<string, LumenIconGraphic>>

export type LumenIconName = keyof typeof lumenIcons

export const lumenIconNames = Object.freeze(
  Object.keys(lumenIcons) as LumenIconName[]
)

export const getLumenIconGraphic = (name: LumenIconName): LumenIconGraphic => lumenIcons[name]
`
}

const generateNativeIconDictionary = icons =>
  `${[
    ...new Set(
      icons.flatMap(icon => [
        `Lumen${toPascalCase(icon.publicName)}IconGraphic`,
        graphicSlug(icon),
        ...icon.publicName.split(':').flatMap(part => part.split('-'))
      ])
    )
  ]
    .sort()
    .join('\n')}\n`

const generateReactNativeGraphicExports = icons => `${generatedHeader}

${icons.map(icon => `export { Lumen${toPascalCase(icon.publicName)}IconGraphic } from './static-icons/${graphicSlug(icon)}.generated.js'`).join('\n')}
`

const generateSwift = icons => {
  const cases = icons.map(icon => `    case ${swiftIdentifier(icon.publicName)} = "${icon.publicName}"`).join('\n')

  return `${generatedHeader}

public enum LumenIconName: String, CaseIterable, Sendable {
${cases}

    var assetName: String {
        "lumen-\\(rawValue.replacingOccurrences(of: ":", with: "-"))-glyph"
    }
}
`
}

const javaStringHash = value => {
  let hash = 0

  for (const character of value) hash = (Math.imul(31, hash) + character.codePointAt(0)) | 0

  return hash & 0x7fff_ffff
}

const composeLookupChunkCount = 16

const generateArkUI = icons => {
  const chunks = Array.from({ length: 16 }, () => [])

  for (const icon of icons) chunks[javaStringHash(icon.publicName) % chunks.length].push(icon)

  const renderVector = icon => {
    const viewport = iconViewport(icon)
    const paths = icon.node.map(node => {
      const filled = icon.style === 'fill' || node[1].fill === 'currentColor'

      return `new LumenIconPath(${JSON.stringify(vectorPathData(node))}, ${filled}, ${icon.style === 'stroke' ? 2 : 0})`
    })

    return `new LumenIconVector(${viewport.dimension}, ${viewport.minX}, ${viewport.minY}, [${paths.join(', ')}])`
  }

  const fallback = icons.find(icon => icon.publicName === 'circle-question-mark')

  if (!fallback) throw new Error('The ArkUI icon fallback must exist in the canonical catalog.')

  const files = new Map()
  const add = (name, source) => {
    const path = join(arkUIIconsPath, name)

    files.set(path, formatGenerated(path, `${generatedHeader}\n\n${source}`))
  }

  chunks.forEach((chunk, index) => {
    add(
      `IconVectors${index}.generated.ts`,
      `import { LumenIconPath, LumenIconVector } from './IconData.generated'
import { LumenIconName } from './IconNames.generated'

export const lumenIconVector${index} = (name: string): LumenIconVector | undefined => {
  switch (name) {
${chunk.map(icon => `    case LumenIconName.${toPascalCase(icon.publicName)}: return ${renderVector(icon)}`).join('\n')}
    default: return undefined
  }
}
`
    )
  })

  add(
    'IconNames.generated.ts',
    `export enum LumenIconName {
${icons.map(icon => `  ${toPascalCase(icon.publicName)} = ${JSON.stringify(icon.publicName)}`).join(',\n')}
}
`
  )

  add(
    'IconData.generated.ts',
    `/** Canonical path geometry; fill and stroke are independent for filled Lucide details. */
export class LumenIconPath {
  readonly commands: string
  readonly filled: boolean
  readonly strokeWidth: number

  constructor(commands: string, filled: boolean, strokeWidth: number) {
    this.commands = commands
    this.filled = filled
    this.strokeWidth = strokeWidth
  }
}

/** Square source viewport, centered without distorting non-square brand artwork. */
export class LumenIconVector {
  readonly dimension: number
  readonly minX: number
  readonly minY: number
  readonly paths: LumenIconPath[]

  constructor(dimension: number, minX: number, minY: number, paths: LumenIconPath[]) {
    this.dimension = dimension
    this.minX = minX
    this.minY = minY
    this.paths = paths
  }
}
`
  )

  add(
    'Icons.generated.ts',
    `import { LumenIconPath, LumenIconVector } from './IconData.generated'
${chunks.map((_, index) => `import { lumenIconVector${index} } from './IconVectors${index}.generated'`).join('\n')}

export { LumenIconPath, LumenIconVector } from './IconData.generated'
export { LumenIconName } from './IconNames.generated'

// Small dispatch modules keep generated source and ArkTS bytecode methods bounded.
export const lumenIconVector = (name: string): LumenIconVector => {
  if (name.length > ${Math.max(...icons.map(icon => icon.publicName.length))}) return ${renderVector(fallback)}

  let hash = 0

  for (let index = 0; index < name.length; index += 1) {
    hash = (Math.imul(31, hash) + name.charCodeAt(index)) | 0
  }

  let vector: LumenIconVector | undefined

  switch ((hash & 0x7fff_ffff) % ${chunks.length}) {
${chunks.map((_, index) => `    case ${index}: vector = lumenIconVector${index}(name); break`).join('\n')}
  }

  return vector ?? ${renderVector(fallback)}
}
`
  )

  return files
}

const composeIconProperty = (icon, prefix) =>
  `    val ${toPascalCase(icon.publicName)}: LumenIconResource get() = LumenIconResource(R.drawable.${prefix}${toResourceName(icon.publicName)})`

// One getter per icon: R8 removes each getter an app never calls, and resource shrinking then drops
// the drawable that only that getter referenced.
const generateComposeIcons = icons => `${generatedHeader}
package com.santi020k.lumen

import com.santi020k.lumen.icons.R

/**
 * Every Lumen catalog icon as a direct drawable reference, such as \`LumenIcons.Search\`. An app
 * keeps only the icons it reads when it builds with R8 and resource shrinking.
 */
object LumenIcons {
${icons.map(icon => composeIconProperty(icon, 'lumen_icon_')).join('\n')}
}
`

const generateComposeIconCatalog = icons => {
  const nameChunks = []

  for (let index = 0; index < icons.length; index += 180) {
    nameChunks.push(icons.slice(index, index + 180).map(icon => `        "${icon.publicName}"`))
  }

  const nameFunctions = nameChunks
    .map((chunk, index) => `private fun lumenIconNames${index}(): List<String> = listOf(\n${chunk.join(',\n')}\n)`)
    .join('\n\n')

  const lookupChunks = Array.from({ length: composeLookupChunkCount }, () => [])

  for (const icon of icons) {
    lookupChunks[javaStringHash(icon.publicName) % composeLookupChunkCount].push(icon)
  }

  const lookupFunctions = lookupChunks
    .map((chunk, index) => {
      const branches = chunk
        .map(icon => `    "${icon.publicName}" -> R.drawable.lumen_icon_${toResourceName(icon.publicName)}`)
        .join('\n')

      return `private fun lumenIconResourceId${index}(name: String): Int = when (name) {\n${branches}\n    else -> 0\n}`
    })
    .join('\n\n')

  const lookupDispatch = lookupChunks.map((_, index) => `    ${index} -> lumenIconResourceId${index}(name)`).join('\n')

  return `${generatedHeader}
package com.santi020k.lumen

import com.santi020k.lumen.icons.R

/**
 * Marks the name-based icon lookup. It references every catalog drawable, so an app that calls it
 * ships the whole catalog. Prefer the \`LumenIcons\` properties.
 */
@RequiresOptIn(
    message = "LumenIconCatalog keeps every catalog icon in the app. Prefer LumenIcons properties.",
    level = RequiresOptIn.Level.ERROR
)
@Retention(AnnotationRetention.BINARY)
@Target(AnnotationTarget.CLASS, AnnotationTarget.FUNCTION, AnnotationTarget.PROPERTY)
annotation class LumenIconCatalogApi

/** Looks up catalog icons by their cross-platform names, such as \`search\` and \`brand:github\`. */
@LumenIconCatalogApi
object LumenIconCatalog {
    /** Every catalog name, sorted. */
    val names: List<String> by lazy {
        buildList {
${nameChunks.map((_, index) => `            addAll(lumenIconNames${index}())`).join('\n')}
        }
    }

    /** The icon for a catalog name, or null when the catalog has no icon by that name. */
    fun resource(name: String): LumenIconResource? =
        lumenIconResourceId(name).takeIf { it != 0 }?.let(::LumenIconResource)
}

${nameFunctions}

private fun lumenIconResourceId(name: String): Int = when (
    (name.hashCode() and Int.MAX_VALUE) % ${composeLookupChunkCount}
) {
${lookupDispatch}
    else -> 0
}

${lookupFunctions}
`
}

const generateComposeChromeIcons = (icons, set) => {
  const byName = new Map(icons.map(icon => [icon.publicName, icon]))
  const chrome = set.names.map(name => {
    const icon = byName.get(name)

    if (!icon) throw new Error(`The ${set.objectName} icon ${name} is not in the catalog.`)

    return icon
  })

  return `${generatedHeader}
package com.santi020k.lumen
${set.resourceImport ? `\nimport ${set.resourceImport}\n` : ''}
/** ${set.summary} */
internal object ${set.objectName} {
${chrome.map(icon => composeIconProperty(icon, set.prefix)).join('\n')}
}
`
}

const generateCompose = icons =>
  new Map([
    [composeIconsPath, generateComposeIcons(icons)],
    [composeIconCatalogPath, generateComposeIconCatalog(icons)],
    ...composeChromeSets.map(set => [set.kotlin, generateComposeChromeIcons(icons, set)])
  ])

const swiftAssetContents = iconName => `${JSON.stringify(
  {
    images: [
      {
        filename: `${iconName}.svg`,
        idiom: 'universal'
      }
    ],
    info: {
      author: 'xcode',
      version: 1
    },
    properties: {
      'preserves-vector-representation': true,
      'template-rendering-intent': 'template'
    }
  },
  null,
  2
)}
`

const assetCatalogContents = `${JSON.stringify(
  {
    info: {
      author: 'xcode',
      version: 1
    }
  },
  null,
  2
)}
`

const createBrandIcons = fab => {
  const brands = new Map()

  for (const icon of Object.values(fab)) {
    if (!brands.has(icon.iconName)) brands.set(icon.iconName, icon)
  }

  return [...brands].map(([name, icon]) => ({
    height: icon.icon[1],
    node: [['path', { d: icon.icon[4] }]],
    publicName: `brand:${name}`,
    source: 'font-awesome-free-brands',
    style: 'fill',
    width: icon.icon[0]
  }))
}

const createInterfaceIcon = (name, icon) => ({
  height: 'size' in icon ? icon.size : icon.height,
  node: icon.node,
  publicName: name,
  source: 'lucide',
  style: 'stroke',
  width: 'size' in icon ? icon.size : icon.width
})

const createInterfaceIcons = lucideIcons => {
  const interfaceIcons = new Map(Object.values(lucideIcons).map(icon => [icon.name, icon]))

  // Names Lumen kept after Lucide renamed the icon draw the icon under its new name on every platform.
  const renamedIcons = lucideRenamedIcons(lucideIcons).map(({ icon, name }) => ({
    ...createInterfaceIcon(name, icon),
    renamedTo: icon.name
  }))

  return [...[...interfaceIcons].map(([name, icon]) => createInterfaceIcon(name, icon)), ...renamedIcons]
}

const validateIcons = icons => {
  const names = new Set()
  const swiftNames = new Set()
  const composeNames = new Set()
  const graphicNames = new Set()

  for (const icon of icons) {
    if (!/^(?:brand:)?[a-z0-9]+(?:-[a-z0-9]+)*$/.test(icon.publicName)) {
      throw new Error(`Invalid cross-platform icon name: ${icon.publicName}.`)
    }

    if (names.has(icon.publicName)) throw new Error(`Duplicate icon name: ${icon.publicName}.`)

    const swiftName = safeCamelCase(icon.publicName)
    const composeName = toPascalCase(icon.publicName)

    if (swiftNames.has(swiftName)) throw new Error(`Duplicate Swift icon name: ${swiftName}.`)

    if (composeNames.has(composeName)) throw new Error(`Duplicate Compose icon name: ${composeName}.`)

    const slug = graphicSlug(icon)

    if (graphicNames.has(slug)) throw new Error(`Duplicate static icon path: ${slug}.`)

    graphicNames.add(slug)

    names.add(icon.publicName)

    swiftNames.add(swiftName)

    composeNames.add(composeName)
  }
}

const loadIcons = async () => {
  const [{ icons: lucideIcons }, { fab }] = await Promise.all([
    import('@lucide/icons'),
    import('@fortawesome/free-brands-svg-icons')
  ])

  const icons = createInterfaceIcons(lucideIcons)

  icons.push(...createBrandIcons(fab))

  icons.sort((a, b) => a.publicName.localeCompare(b.publicName))

  validateIcons(icons)

  return icons
}

const expectedFiles = async notices => {
  const icons = await loadIcons()

  const files = new Map([
    [reactNativePath, generateReactNative(icons)],
    [reactNativeGraphicExportsPath, generateReactNativeGraphicExports(icons)],
    [nativeIconDictionaryPath, generateNativeIconDictionary(icons)],
    [swiftPath, generateSwift(icons)],
    ...generateCompose(icons),
    ...generateArkUI(icons),
    [join(swiftAssetsPath, 'Contents.json'), assetCatalogContents],
    ...packageNoticePaths.map(path => [path, notices])
  ])

  for (const icon of icons) {
    files.set(join(reactNativeGraphicsPath, `${graphicSlug(icon)}.generated.tsx`), generateReactNativeGraphic(icon))

    const assetSlug = icon.publicName.replace(':', '-')
    const swiftName = `lumen-${assetSlug}-glyph`
    const imageSetPath = join(swiftAssetsPath, `${swiftName}.imageset`)
    const drawableName = `lumen_icon_${toResourceName(icon.publicName)}.xml`

    files.set(join(imageSetPath, 'Contents.json'), swiftAssetContents(swiftName))

    files.set(join(imageSetPath, `${swiftName}.svg`), renderSvg(icon))

    files.set(join(composeDrawablesPath, drawableName), renderVectorDrawable(icon))

    for (const set of composeChromeSets) {
      if (set.names.includes(icon.publicName)) {
        files.set(
          join(set.drawables, `${set.prefix}${toResourceName(icon.publicName)}.xml`),
          renderVectorDrawable(icon)
        )
      }
    }
  }

  return { files, icons }
}

const listFiles = async directory => {
  let entries

  try {
    entries = await readdir(directory, { withFileTypes: true })
  } catch (error) {
    if (error?.code === 'ENOENT') return []

    throw error
  }

  const files = await Promise.all(
    entries.map(async entry => {
      const path = join(directory, entry.name)

      return entry.isDirectory() ? listFiles(path) : [path]
    })
  )

  return files.flat()
}

const listGeneratedChromeDrawables = async set =>
  (await listFiles(set.drawables)).filter(path => path.endsWith('.xml') && basename(path).startsWith(set.prefix))

const readExisting = async path => {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return

    throw error
  }
}

const checkGeneratedFiles = async files => {
  const mismatches = []

  for (const [path, expected] of files) {
    if ((await readExisting(path)) !== expected) mismatches.push(relative(repositoryRoot, path))
  }

  const generatedFiles = [
    ...(await listFiles(reactNativeGraphicsPath)),
    ...(await listFiles(swiftAssetsPath)),
    ...(await listFiles(arkUIIconsPath)),
    ...(await listFiles(composeDrawablesPath)).filter(path => /lumen_icon_[^/]+\.xml$/.test(path)),
    ...(await Promise.all(composeChromeSets.map(async set => listGeneratedChromeDrawables(set)))).flat()
  ]

  for (const path of generatedFiles) {
    if (!files.has(path)) mismatches.push(relative(repositoryRoot, path))
  }

  if (mismatches.length > 0) {
    throw new Error(`Generated platform icons are stale:\n${[...new Set(mismatches)].sort().join('\n')}`)
  }
}

const writeGeneratedFiles = async files => {
  await rm(reactNativeGraphicsPath, { force: true, recursive: true })

  await rm(swiftAssetsPath, { force: true, recursive: true })

  await rm(arkUIIconsPath, { force: true, recursive: true })

  for (const path of await listFiles(composeDrawablesPath)) {
    if (/lumen_icon_[^/]+\.xml$/.test(path)) await unlink(path)
  }

  for (const set of composeChromeSets) {
    for (const path of await listGeneratedChromeDrawables(set)) await unlink(path)
  }

  for (const [path, contents] of files) {
    await mkdir(dirname(path), { recursive: true })

    await writeFile(path, contents)
  }
}

await readCatalog()

const notices = await readFile(noticesPath, 'utf8')
const { files, icons } = await expectedFiles(notices)
const interfaceCount = icons.filter(icon => icon.source === 'lucide').length
const brandCount = icons.length - interfaceCount

if (checkOnly) {
  await checkGeneratedFiles(files)

  process.stdout.write(`Checked ${interfaceCount} interface and ${brandCount} brand icons.\n`)
} else {
  await writeGeneratedFiles(files)

  process.stdout.write(`Generated ${interfaceCount} interface and ${brandCount} brand icons.\n`)
}
