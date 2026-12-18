import {
  createSourceFile,
  type ExportDeclaration,
  type ImportDeclaration,
  isExportDeclaration,
  isImportDeclaration,
  isNamedExports,
  isNamedImports,
  isStringLiteral,
  ScriptKind,
  ScriptTarget,
  type SourceFile,
  type Statement
} from 'typescript'

import { findMarkupTagEnd, getMarkupStart, getTagNameEnd, parseMarkupAttributes } from './source-parsing.js'
import { lumen6RemovedIconNames } from './v6-removed-icon-names.js'

/**
 * Lucide static web icon exports renamed in Lumen 6. Keep in sync with the "Icon renames" table in
 * docs/releases/v6.0.0.md.
 */
const lumen6RenamedIconExports = {
  Album: 'SquareBookmark',
  ArchiveRestore: 'ArchiveArrowUp',
  BadgeAlert: 'BadgeExclamationPoint',
  BatteryWarning: 'BatteryExclamationPoint',
  Bold: 'LetterB',
  BookAlert: 'BookExclamationPoint',
  BookMarked: 'BookBookmark',
  Building2: 'BuildingComplex',
  CircleAlert: 'CircleExclamationPoint',
  CircleArrowOutDownLeft: 'CircleArrowDownLeftExit',
  CircleArrowOutDownRight: 'CircleArrowDownRightExit',
  CircleArrowOutUpLeft: 'CircleArrowUpLeftExit',
  CircleArrowOutUpRight: 'CircleArrowUpRightExit',
  CircleParking: 'CircleLetterP',
  CircleParkingOff: 'CircleLetterPOff',
  ClockAlert: 'ClockExclamationPoint',
  CloudAlert: 'CloudExclamationPoint',
  Copyright: 'CircleLetterC',
  FlipHorizontal2: 'CaretsToAxisDashedHorizontal',
  FlipVertical2: 'CaretsToAxisDashedVertical',
  FoldHorizontal: 'ArrowsToAxisDashedVertical',
  FoldVertical: 'ArrowsToAxisDashedHorizontal',
  Heading: 'LetterH',
  MailWarning: 'MailExclamationPoint',
  MessageCircleWarning: 'MessageCircleExclamationPoint',
  MessageSquareWarning: 'MessageSquareExclamationPoint',
  Music: 'EighthNotes',
  Music2: 'EighthNote',
  Music3: 'HalfNote',
  Music4: 'SixteenthNotes',
  OctagonAlert: 'OctagonExclamationPoint',
  SearchAlert: 'SearchExclamationPoint',
  ShieldAlert: 'ShieldExclamationPoint',
  SquareArrowOutDownLeft: 'SquareArrowDownLeftExit',
  SquareArrowOutDownRight: 'SquareArrowDownRightExit',
  SquareArrowOutUpLeft: 'SquareArrowUpLeftExit',
  SquareArrowOutUpRight: 'SquareArrowUpRightExit',
  SquareCenterlineDashedHorizontal: 'SquareAxisDashedVertical',
  SquareCenterlineDashedVertical: 'SquareAxisDashedHorizontal',
  SquareM: 'SquareLetterM',
  SquareParking: 'SquareLetterP',
  SquareParkingOff: 'SquareLetterPOff',
  Trash2: 'Trash',
  TriangleAlert: 'TriangleExclamationPoint',
  TrianglesCenterlineDashedHorizontal: 'CaretsToAxisDashedHorizontal',
  TrianglesCenterlineDashedVertical: 'CaretsToAxisDashedVertical',
  UnfoldHorizontal: 'ArrowsFromAxisDashedVertical',
  UnfoldVertical: 'ArrowsFromAxisDashedHorizontal'
} as const satisfies Readonly<Record<string, string>>

type Lumen6RenamedIconExport = keyof typeof lumen6RenamedIconExports

const lumen6IconModules: ReadonlySet<string> = new Set([
  '@santi020k/lumen-core/icon-data',
  '@santi020k/lumen-react/icons'
])

/** Modules that export the Lumen 6 color token replacements. */
const lumen6ColorTokenModules = ['@santi020k/lumen', '@santi020k/lumen-core', '@santi020k/lumen-core/tokens'] as const

interface Lumen6CoreReplacement {
  /** Binding to import instead. */
  importName: string
  /** Modules that export `importName`; other imports point to the core root entry. */
  modules: readonly string[]
  /** Extra guidance when the replacement is not a drop-in rename. */
  note?: string
  /** Expression or type that replaces each use. */
  replacement: string
  /** Whether the replacement must be imported with `type`. */
  typeOnly?: boolean
}

/** Deprecated core aliases removed in Lumen 6 and their replacements. */
const lumen6RemovedCoreExports = {
  exportThemeFigmaVariables: {
    importName: 'exportLumenThemePackFigma',
    modules: ['@santi020k/lumen-core'],
    note: "exportLumenThemePackFigma takes a LumenThemePack and returns light and dark modes; for single-mode theme builder output use exportThemeBuilderValue(tokens, scheme, 'figma').",
    replacement: 'exportLumenThemePackFigma'
  },
  LumenDateLocale: {
    importName: 'LumenLocale',
    modules: ['@santi020k/lumen-core'],
    replacement: 'LumenLocale',
    typeOnly: true
  },
  lumenChart: {
    importName: 'lumenChartCssColorTokens',
    modules: lumen6ColorTokenModules,
    replacement: 'lumenChartCssColorTokens.light'
  },
  lumenColors: {
    importName: 'lumenCssColorTokens',
    modules: lumen6ColorTokenModules,
    replacement: 'lumenCssColorTokens.light'
  },
  lumenDarkChart: {
    importName: 'lumenChartCssColorTokens',
    modules: lumen6ColorTokenModules,
    replacement: 'lumenChartCssColorTokens.dark'
  },
  lumenDarkColors: {
    importName: 'lumenCssColorTokens',
    modules: lumen6ColorTokenModules,
    replacement: 'lumenCssColorTokens.dark'
  },
  lumenDateLocales: { importName: 'lumenLocales', modules: ['@santi020k/lumen-core'], replacement: 'lumenLocales' },
  resolveLumenDateLocale: {
    importName: 'resolveLumenLocale',
    modules: ['@santi020k/lumen-core'],
    replacement: 'resolveLumenLocale'
  }
} as const satisfies Readonly<Record<string, Lumen6CoreReplacement>>

type Lumen6RemovedCoreExport = keyof typeof lumen6RemovedCoreExports

/** Public modules that exposed the removed core aliases. Lumen core has no dates subpath export. */
const lumen6CoreModules: ReadonlySet<string> = new Set([
  '@santi020k/lumen',
  '@santi020k/lumen-core',
  '@santi020k/lumen-core/figma',
  '@santi020k/lumen-core/tokens'
])

const isRemovedCoreExport = (name: string): name is Lumen6RemovedCoreExport => {
  const removed: Readonly<Record<string, unknown>> = lumen6RemovedCoreExports

  return Object.hasOwn(removed, name)
}

const isRenamedIconExport = (name: string): name is Lumen6RenamedIconExport => {
  const renamed: Readonly<Record<string, string>> = lumen6RenamedIconExports

  return Object.hasOwn(renamed, name)
}

interface Lumen6IconRemoval {
  kind: 'icon-export'
  local: string
  module: string
  removed: Lumen6RenamedIconExport
  replacement: string
}

interface Lumen6CoreRemoval {
  importName: string
  kind: 'core-export'
  local: string
  module: string
  note?: string
  removed: Lumen6RemovedCoreExport
  replacement: string
  /** Module to import the replacement from. */
  replacementModule: string
  typeOnly: boolean
}

interface Lumen6MarkupRemoval {
  kind: 'card-glass-variant' | 'phone-countries'
  tag: string
}

interface Lumen6IconNameRemoval {
  attribute: 'icon' | 'name'
  kind: 'icon-name'
  removed: string
  replacement: string
  tag: string
}

export type Lumen6Removal = Lumen6CoreRemoval | Lumen6IconNameRemoval | Lumen6IconRemoval | Lumen6MarkupRemoval

export interface ModuleBinding {
  imported: string
  local: string
  module: string
}

const scriptKind = (file: string): ScriptKind => {
  if (/\.[cm]?ts$/u.test(file)) return ScriptKind.TS

  if (/\.[cm]?js$/u.test(file)) return ScriptKind.JS

  return ScriptKind.TSX
}

const parseScript = (body: string, kind: ScriptKind): SourceFile | undefined => {
  try {
    return createSourceFile('lumen-v6-removals.tsx', body, ScriptTarget.Latest, false, kind)
  } catch (error: unknown) {
    if (!(error instanceof RangeError)) throw error

    return undefined
  }
}

const importBindings = (statement: ImportDeclaration, module: string): ModuleBinding[] => {
  const clause = statement.importClause
  const bindings = clause?.namedBindings
  const defaultBinding = clause?.name ? [{ imported: 'default', local: clause.name.text, module }] : []

  if (!bindings || !isNamedImports(bindings)) return defaultBinding

  return [
    ...defaultBinding,
    ...bindings.elements.map(element => ({
      imported: (element.propertyName ?? element.name).text,
      local: element.name.text,
      module
    }))
  ]
}

const exportBindings = (statement: ExportDeclaration): ModuleBinding[] => {
  const { exportClause, moduleSpecifier } = statement

  if (!moduleSpecifier || !isStringLiteral(moduleSpecifier) || !exportClause || !isNamedExports(exportClause)) return []

  const moduleName = moduleSpecifier.text

  return exportClause.elements.map(element => ({
    imported: (element.propertyName ?? element.name).text,
    local: element.name.text,
    module: moduleName
  }))
}

const statementBindings = (statement: Statement): ModuleBinding[] => {
  if (isImportDeclaration(statement)) {
    return isStringLiteral(statement.moduleSpecifier) ? importBindings(statement, statement.moduleSpecifier.text) : []
  }

  return isExportDeclaration(statement) ? exportBindings(statement) : []
}

const readScriptBody = (source: string, file: string): { body: string; leadingOnly: boolean } | undefined => {
  if (/\.html?$/u.test(file)) return undefined

  if (!file.endsWith('.astro')) return { body: source, leadingOnly: false }

  const markupStart = getMarkupStart(source, file)

  if (markupStart === 0) return { body: source, leadingOnly: true }

  const opening = source.indexOf('---')
  const bodyEnd = Math.max(opening + 3, markupStart - '---'.length)

  return { body: source.slice(opening + 3, bodyEnd), leadingOnly: false }
}

/** Reads the named and default import and re-export bindings of a script, or an Astro file's front matter. */
export const readModuleBindings = (source: string, file: string): ModuleBinding[] => {
  const script = readScriptBody(source, file)

  if (!script || (!script.body.includes('import') && !script.body.includes('export'))) return []

  const bindings: ModuleBinding[] = []

  for (const statement of parseScript(script.body, scriptKind(file))?.statements ?? []) {
    if (script.leadingOnly && !isImportDeclaration(statement)) break

    bindings.push(...statementBindings(statement))
  }

  return bindings
}

const lumenComponentModule = /^@santi020k\/lumen-(?:astro|react)(?:\/|$)/u

const normalizedSegment = (module: string): string =>
  (module.split('/').at(-1) ?? '')
    .replace(/\.[a-z]+$/u, '')
    .replaceAll('-', '')
    .toLowerCase()

const componentLocals = (bindings: readonly ModuleBinding[], component: string): Set<string> =>
  new Set(
    bindings
      .filter(
        binding =>
          lumenComponentModule.test(binding.module) &&
          (binding.imported === component ||
            (binding.imported === 'default' && normalizedSegment(binding.module) === component.toLowerCase()))
      )
      .map(binding => binding.local)
  )

const lumenComponentLocals = (bindings: readonly ModuleBinding[]): Set<string> =>
  new Set(bindings.filter(binding => lumenComponentModule.test(binding.module)).map(binding => binding.local))

const isGlassValue = (kind: string, value: string | undefined): boolean => {
  if (value === undefined) return false

  if (kind === 'literal') return value === 'glass'

  return value === '"glass"' || value === "'glass'" || value === '`glass`'
}

interface TagTargets {
  cards: ReadonlySet<string>
  components: ReadonlySet<string>
  icons: ReadonlySet<string>
  phones: ReadonlySet<string>
}

type MarkupAttribute = ReturnType<typeof parseMarkupAttributes>[number]

// Mirrors the core icon registry normalization; both patterns match in linear time.
const toIconKey = (value: string): string =>
  value
    .trim()
    .replaceAll(/([a-z0-9])([A-Z])/gu, '$1-$2')
    .replaceAll(/[\s_]+/gu, '-')
    .toLowerCase()

const isStringQuote = (value: string | undefined): value is '"' | "'" | '`' =>
  value === '"' || value === "'" || value === '`'

/** Returns a static string attribute value, including a quoted JSX or Astro expression such as {'x'}. */
const staticStringValue = ({ value, valueKind }: MarkupAttribute): string | undefined => {
  if (value === undefined || valueKind === 'boolean') return undefined

  if (valueKind === 'literal') return value

  const expression = value.trim()
  const quote = expression[0]

  if (expression.length < 2 || !isStringQuote(quote) || expression.at(-1) !== quote) return undefined

  const inner = expression.slice(1, -1)

  return inner.includes(quote) || inner.includes('\\') || inner.includes('${') ? undefined : inner
}

const removedIconName = (
  attribute: MarkupAttribute
): Pick<Lumen6IconNameRemoval, 'removed' | 'replacement'> | undefined => {
  const value = staticStringValue(attribute)

  if (value === undefined) return undefined

  // Lumen 6 also removed the `brand:x` alias from @santi020k/lumen-icons-brand.
  if (value.trim().toLowerCase() === 'brand:x') return { removed: 'brand:x', replacement: 'brand:x-twitter' }

  // Other prefixed names resolve through registered icon packs, which keep their own names.
  if (value.includes(':')) return undefined

  const removed = toIconKey(value)
  const replacement = Object.hasOwn(lumen6RemovedIconNames, removed) ? lumen6RemovedIconNames[removed] : undefined

  return replacement === undefined ? undefined : { removed, replacement }
}

const iconNameRemovals = (
  tag: string,
  attributes: readonly MarkupAttribute[],
  targets: TagTargets
): Lumen6IconNameRemoval[] => {
  const element = tag.toLowerCase()
  const isElement = element.startsWith('lumen-')

  if (!isElement && !targets.components.has(tag)) return []

  const isIcon = isElement ? element === 'lumen-icon' : targets.icons.has(tag)

  const iconAttribute = (name: string): Lumen6IconNameRemoval['attribute'] | undefined => {
    if (name === 'icon') return 'icon'

    return isIcon && name === 'name' ? 'name' : undefined
  }

  return attributes.flatMap((attribute): Lumen6IconNameRemoval[] => {
    const name = iconAttribute(attribute.name)
    const removal = name ? removedIconName(attribute) : undefined

    return name && removal ? [{ attribute: name, kind: 'icon-name', tag, ...removal }] : []
  })
}

const tagRemovals = (tag: string, attributes: MarkupAttribute[], targets: TagTargets): Lumen6Removal[] => {
  const isElementCard = tag.toLowerCase() === 'lumen-card'
  const removals: Lumen6Removal[] = [...iconNameRemovals(tag, attributes, targets)]

  if (
    (isElementCard || targets.cards.has(tag)) &&
    attributes.some(attribute => attribute.name === 'variant' && isGlassValue(attribute.valueKind, attribute.value))
  ) {
    removals.push({ kind: 'card-glass-variant', tag: isElementCard ? 'lumen-card' : tag })
  }

  if (targets.phones.has(tag) && attributes.some(attribute => attribute.name === 'countries')) {
    removals.push({ kind: 'phone-countries', tag })
  }

  return removals
}

const isTargetTag = (tag: string, targets: TagTargets): boolean =>
  tag.toLowerCase().startsWith('lumen-') || targets.components.has(tag)

// Linear scan: every character is visited by at most one tag scan because the cursor always moves
// past the end of an inspected tag, and attribute parsing is bounded to the tag slice.
const markupRemovals = (source: string, file: string, targets: TagTargets): Lumen6Removal[] => {
  const removals: Lumen6Removal[] = []
  let cursor = getMarkupStart(source, file)

  while (cursor < source.length) {
    const open = source.indexOf('<', cursor)

    if (open < 0) break

    if (source.startsWith('<!--', open)) {
      const close = source.indexOf('-->', open + 4)

      cursor = close < 0 ? source.length : close + 3

      continue
    }

    const nameEnd = getTagNameEnd(source, open + 1)
    const tag = source.slice(open + 1, nameEnd)

    if (!tag || !isTargetTag(tag, targets)) {
      cursor = Math.max(open + 1, nameEnd)

      continue
    }

    const tagEnd = findMarkupTagEnd(source, nameEnd)
    const tagSource = source.slice(open, tagEnd)

    removals.push(...tagRemovals(tag, parseMarkupAttributes(tagSource, nameEnd - open, tagSource.length), targets))

    cursor = tagEnd + 1
  }

  return removals
}

const bindingRemovals = (binding: ModuleBinding): Lumen6Removal[] => {
  if (lumen6IconModules.has(binding.module) && isRenamedIconExport(binding.imported)) {
    return [
      {
        kind: 'icon-export',
        local: binding.local,
        module: binding.module,
        removed: binding.imported,
        replacement: lumen6RenamedIconExports[binding.imported]
      }
    ]
  }

  if (lumen6CoreModules.has(binding.module) && isRemovedCoreExport(binding.imported)) {
    const replacement: Lumen6CoreReplacement = lumen6RemovedCoreExports[binding.imported]

    return [
      {
        importName: replacement.importName,
        kind: 'core-export',
        local: binding.local,
        module: binding.module,
        ...(replacement.note === undefined ? {} : { note: replacement.note }),
        removed: binding.imported,
        replacement: replacement.replacement,
        replacementModule: replacement.modules.includes(binding.module) ? binding.module : '@santi020k/lumen-core',
        typeOnly: replacement.typeOnly === true
      }
    ]
  }

  return []
}

/** Finds Lumen 6 removed public surfaces used by one consumer source file. */
export const findLumen6Removals = (source: string, file: string): Lumen6Removal[] => {
  if (file.endsWith('.css')) return []

  const bindings = readModuleBindings(source, file)
  const exports = bindings.flatMap(bindingRemovals)

  const targets = {
    cards: componentLocals(bindings, 'Card'),
    components: lumenComponentLocals(bindings),
    icons: componentLocals(bindings, 'Icon'),
    phones: componentLocals(bindings, 'PhoneInput')
  }

  const markup = source.includes('<') ? markupRemovals(source, file, targets) : []

  return [...exports, ...markup]
}
