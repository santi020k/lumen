import { isPassThroughAttribute, nearestNames } from './corrections.js'
import type {
  LumenComponentSnapshot,
  LumenData,
  LumenFramework,
  LumenFrameworkSnapshot,
  LumenIconPack,
  LumenRemovedExportSnapshot
} from './data.js'
import { loadLumenData } from './data.js'
import { iconNameStatus, nearestIconNames } from './icons.js'
import { reactNativeIconMigration } from './migration.js'
import type { LumenProjectUsage } from './project.js'
import type { LumenToolResult } from './tools.js'
import { propTranslationFor, translationFor, translationText } from './translations.js'
import {
  type ImportScan,
  isDynamicValue,
  isLumenSource,
  isVariantProp,
  isWhitespace,
  lineStarts,
  lumenComponentKey,
  lumenImportBinding,
  lumenImportName,
  type MarkupScan,
  normalizedName,
  positionOf,
  type ScannedTag,
  scanImports,
  scanMarkup,
  staticTextContent,
  type TagAttribute,
  variantValue
} from './validation-scan.js'
import {
  arbitraryLength,
  classTokens,
  isPaletteUtility,
  type LengthKind,
  rawColors,
  rawLengths
} from './validation-style.js'

type ValidationSeverity = 'error' | 'info' | 'warning'

/** Every rule `lumen_validate` reports; the MCP output schema enumerates the same list. */
export const validationRuleIds = [
  'astro-runtime',
  'elements-registration',
  'excess-motion',
  'framework-package-mismatch',
  'glass-dense-form',
  'hand-rolled-component',
  'heading-level-skip',
  'invalid-prop-value',
  'label-content-mismatch',
  'missing-accessible-name',
  'missing-alt',
  'missing-required-prop',
  'multiple-primary-actions',
  'native-element',
  'nested-card',
  'new-variant',
  'orphan-part',
  'palette-class',
  'raw-color',
  'raw-font-size',
  'raw-spacing',
  'removed-api',
  'unknown-component',
  'unknown-icon',
  'unknown-prop'
] as const

export type ValidationRuleId = (typeof validationRuleIds)[number]

interface ValidationIssue {
  column: number
  component?: string
  line: number
  message: string
  ruleId: ValidationRuleId
  severity: ValidationSeverity
  suggestion: string
}

export interface ValidationReport {
  catalogVersion: string
  componentsChecked: string[]
  framework: LumenFramework
  issues: ValidationIssue[]
  /** Present when the snippet was compared with an existing project. */
  project?: { components: number; excludedFiles: string[]; root: string; truncated: boolean }
  summary: {
    errors: number
    infos: number
    warnings: number
  }
  truncated: boolean
  valid: boolean
}

/** Upper bound on the snippet size accepted by the MCP tool. */
export const maxValidationCodeLength = 200_000

const maxIssues = 200
const maxChildrenWindow = 2_000
const maxVariantExamples = 5

const frameworkPackages: Record<LumenFramework, string> = {
  astro: '@santi020k/lumen-astro',
  elements: '@santi020k/lumen-elements',
  react: '@santi020k/lumen-react'
}

const nativeElementComponents: Readonly<Record<string, string>> = {
  button: 'Button',
  dialog: 'Dialog',
  hr: 'Separator',
  kbd: 'Kbd',
  label: 'Label',
  meter: 'Meter',
  progress: 'Progress',
  select: 'Select',
  table: 'Table',
  textarea: 'Textarea'
}

interface NativeChildContract {
  /** A marker attribute the child must carry, when the wrapper enhances only its marked children. */
  attribute?: string
  /** The wrapper moves this child's label to the child it names. */
  labelsNamedChild?: true
  /** The wrapper names the first such child; later ones keep the ordinary name check. */
  namedByWrapper?: true
  tag: string
  /** The input type the wrapper requires, when it enhances only inputs of that type. */
  type?: string
}

// Native children a Lumen wrapper's documented contract requires. Table renders a wrapper around a
// native <table>; lumen-dialog and lumen-alert-dialog own a native <dialog> child. lumen-date-picker
// enhances its marked native date input and names its marked trigger from that input's label.
// lumen-date-range-picker keeps its two native date inputs in range.
const nativeChildContracts: Readonly<Record<LumenFramework, Readonly<Record<string, readonly NativeChildContract[]>>>> =
  {
    astro: { Table: [{ tag: 'table' }] },
    elements: {
      AlertDialog: [{ tag: 'dialog' }],
      DatePicker: [
        { attribute: 'data-ui-date-picker-native', labelsNamedChild: true, tag: 'input' },
        { attribute: 'data-ui-date-picker-trigger', namedByWrapper: true, tag: 'button' }
      ],
      DateRangePicker: [{ tag: 'input', type: 'date' }],
      Dialog: [{ tag: 'dialog' }],
      Table: [{ tag: 'table' }]
    },
    react: { Table: [{ tag: 'table' }] }
  }

const inputTypeComponents: Readonly<Record<string, string>> = {
  button: 'Button',
  checkbox: 'Checkbox',
  color: 'ColorPicker',
  date: 'DatePicker',
  email: 'Input',
  file: 'FileUpload',
  number: 'NumberField',
  password: 'PasswordField',
  radio: 'RadioGroup',
  range: 'Slider',
  reset: 'Button',
  search: 'SearchField',
  submit: 'Button',
  tel: 'PhoneInput',
  text: 'Input',
  time: 'TimeField',
  url: 'Input'
}

const labelledComponents = new Set(['Button', 'CopyButton', 'Toggle'])
const classAttributes = new Set(['class', 'class:list', 'className'])
const accessibleNameAttributes = ['aria-label', 'aria-labelledby', 'title']
const hiddenLabelMarkers = ['{', '<slot', 'VisuallyHidden', 'sr-only', 'ui-visually-hidden']

// Elements that take their accessible name from their content, where an aria-label replaces the
// visible text (WCAG 2.5.3 Label in Name; axe label-content-name-mismatch).
const nameFromContentElements = new Set(['a', 'button', 'option', 'summary'])
const nameFromContentRoles = new Set([
  'button',
  'checkbox',
  'gridcell',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'switch',
  'tab',
  'treeitem'
])
// Lumen components and React parts whose root is a button, link, tab or menu item.
const nameFromContentComponents = new Set([
  'BackToTop',
  'Button',
  'ButtonLink',
  'CopyButton',
  'DropdownMenuItem',
  'DropdownMenuTrigger',
  'Link',
  'PopoverTrigger',
  'SearchDialogTrigger',
  'SidebarItem',
  'SidebarTrigger',
  'SkipLink',
  'TabsTrigger',
  'Toggle'
])

type IssueInput = Omit<ValidationIssue, 'column' | 'line'>

interface CatalogIndex {
  allowedValues: Map<string, Map<string, string[]>>
  byKebab: Map<string, LumenComponentSnapshot>
  byName: Map<string, LumenComponentSnapshot>
  byTagName: Map<string, LumenComponentSnapshot>
  /** React compound parts such as DropdownMenuItem, keyed by export name, mapped to their component. */
  reactParts: Map<string, LumenComponentSnapshot>
}

/** Where a wrapper's required native child may appear: from the wrapper's opening tag to its closing tag. */
interface NativeChildScope {
  children: readonly NativeChildContract[]
  end: number
  /**
   * Where the first element carrying each marker a child contract names starts, whatever its tag, as
   * the wrapper's querySelector finds it.
   */
  firstMarked: Map<string, number>
  /** The first child whose label the wrapper moves to its named child. */
  labelSource?: ScannedTag
  /** The first child the wrapper can name, checked once the whole wrapper has been read. */
  namedChild?: ScannedTag
  start: number
  /** The innermost template around the wrapper, or -1; the wrapper sees only parts in the same tree. */
  template: number
}

interface ResolvedTag {
  component: LumenComponentSnapshot
  detail: LumenFrameworkSnapshot
}

interface ValidationContext {
  checked: Set<string>
  /** Lumen import names already reported as missing, so their tags aren't reported again. */
  reportedImports: Set<string>
  code: string
  data: LumenData
  /** Start offsets, in document order, of the parts the DatePicker enhancer requires besides its children. */
  datePickerParts: {
    /** Starts of the closing tags that pair with an element, in order, and where each element opens. */
    closeStarts: readonly number[]
    closeOpens: ReadonlyMap<number, number>
    /** Part starts grouped by the template around them, as from partPositions. */
    controls: PartPositions
    popovers: PartPositions
    values: ReadonlyMap<number, ScannedTag>
    valueStarts: PartPositions
    tags: readonly ScannedTag[]
    tagStarts: readonly number[]
  }
  framework: LumenFramework
  /** Nearest-name suggestions per unknown icon, bounded by maxIconSuggestionLookups. */
  iconSuggestions: Map<string, string[]>
  imports: ImportScan
  index: CatalogIndex
  /** Ids that a label's for or htmlFor attribute targets. */
  labelTargets: Set<string>
  /** The next closing position found per wrapper tag name, or -1 when none follows. */
  /** Each element's closing tag start, by its opening tag start. */
  elementCloses: ReadonlyMap<number, number>
  /** The opening tag starts of elements that hold nothing. */
  emptyElements: ReadonlySet<number>
  /** The innermost template around each tag, by tag start; tags outside every template are absent. */
  templates: ReadonlyMap<number, number>
  nativeChildScopes: NativeChildScope[]
  /** Open wrapper scopes by the native child contract they expect, innermost last. */
  nativeChildStacks: Map<string, NativeChildScope[]>
  project: LumenProjectUsage | undefined
  report: (offset: number, issue: IssueInput) => void
  usesElements: boolean
  usesRuntimeComponent: boolean
}

const indexCache = new WeakMap<LumenData, CatalogIndex>()

/** Literal union members such as `"default" | "ghost"`; null when any member is not a string literal. */
const literalUnion = (value: string): string[] | null => {
  const literals: string[] = []

  for (const member of value.split('|')) {
    const trimmed = member.trim()
    const quote = trimmed.slice(0, 1)

    if (trimmed.length < 2 || (quote !== '"' && quote !== "'") || !trimmed.endsWith(quote)) return null

    literals.push(trimmed.slice(1, -1))
  }

  return literals.length > 0 ? literals : null
}

const apiAttributeNames = (attribute: string): string[] =>
  attribute
    .split(',')
    .map(name => name.trim())
    .filter(name => name.length > 0 && !name.includes(' '))

const allowedValuesFor = (component: LumenComponentSnapshot, framework: LumenFramework): Map<string, string[]> => {
  const allowed = new Map<string, string[]>()

  for (const row of component.apiReference) {
    const literals = row.frameworks && !row.frameworks.includes(framework) ? null : literalUnion(row.values)

    for (const name of literals ? apiAttributeNames(row.attribute) : []) allowed.set(name, literals ?? [])
  }

  for (const prop of component.frameworkDetails[framework].props) {
    const literals = allowed.has(prop.name) ? null : literalUnion(prop.type)

    if (literals) allowed.set(prop.name, literals)
  }

  return allowed
}

const catalogIndex = (data: LumenData): CatalogIndex => {
  const cached = indexCache.get(data)

  if (cached) return cached

  const index: CatalogIndex = {
    allowedValues: new Map(),
    byKebab: new Map(),
    byName: new Map(),
    byTagName: new Map(),
    reactParts: new Map()
  }

  for (const component of data.components) {
    const tagName = component.frameworkDetails.elements.tagName

    index.byName.set(component.name, component)

    index.byKebab.set(component.kebab, component)

    if (tagName) index.byTagName.set(tagName, component)

    for (const part of component.frameworkDetails.react.parts ?? []) index.reactParts.set(part.name, component)
  }

  indexCache.set(data, index)

  return index
}

const cachedAllowedValues = (context: ValidationContext, component: LumenComponentSnapshot): Map<string, string[]> => {
  const key = `${context.framework}:${component.name}`
  const cached = context.index.allowedValues.get(key)

  if (cached) return cached

  const allowed = allowedValuesFor(component, context.framework)

  context.index.allowedValues.set(key, allowed)

  return allowed
}

const sourceFramework = (source: string): LumenFramework | null => {
  for (const framework of ['astro', 'elements', 'react'] as const) {
    const packageName = frameworkPackages[framework]

    if (source === packageName || source.startsWith(`${packageName}/`)) return framework
  }

  return null
}

const hasAttribute = (tag: ScannedTag, names: readonly string[]): boolean =>
  tag.attributes.some(entry => names.includes(entry.name))

const namedCharacterReferences = new Map([
  ['amp', '&'],
  ['AMP', '&'],
  ['apos', "'"],
  ['gt', '>'],
  ['GT', '>'],
  ['lt', '<'],
  ['LT', '<'],
  ['NewLine', '\n'],
  ['nbsp', '\u00a0'],
  ['NonBreakingSpace', '\u00a0'],
  ['quot', '"'],
  ['QUOT', '"'],
  ['Tab', '\t'],
  // Space characters, so a name made only of them reads as blank.
  // cspell:words emsp ensp hairsp numsp puncsp thinsp
  ['emsp', '\u2003'],
  ['emsp13', '\u2004'],
  ['emsp14', '\u2005'],
  ['ensp', '\u2002'],
  ['hairsp', '\u200a'],
  ['MediumSpace', '\u205f'],
  ['numsp', '\u2007'],
  ['puncsp', '\u2008'],
  ['ThickSpace', '\u205f\u200a'],
  ['thinsp', '\u2009'],
  ['ThinSpace', '\u2009'],
  ['VeryThinSpace', '\u200a']
])

/** Named references HTML still reads without a semicolon, longest first, as HTML matches the longest. */
const legacyCharacterReferences = ['nbsp', 'quot', 'QUOT', 'amp', 'AMP', 'gt', 'GT', 'lt', 'LT']

/** A named reference is read only this far past its `&`, so decoding stays linear. */
const maxCharacterReferenceLength = 32

const alphanumeric = /^[\da-z]$/iu
const decimalDigit = /^\d$/u
const hexDigit = /^[\da-f]$/iu

/** HTML reads a reference in an attribute value differently from one in text. */
type ReferenceContext = 'attribute' | 'text'

interface CharacterReference {
  character: string
  /** Where the text after the reference starts. */
  end: number
}

/**
 * The numeric reference after `&#` at `start`, such as `32;`, `x20` or `32`: HTML reads one without
 * its semicolon too. Every digit is read once.
 */
const numericCharacterReference = (text: string, start: number): CharacterReference | null => {
  const hex = text[start] === 'x' || text[start] === 'X'
  const digit = hex ? hexDigit : decimalDigit
  const digitsStart = hex ? start + 1 : start
  let digitsEnd = digitsStart

  while (digit.test(text[digitsEnd] ?? '')) digitsEnd++

  if (digitsEnd === digitsStart) return null

  const codePoint = Number.parseInt(text.slice(digitsStart, digitsEnd), hex ? 16 : 10)
  const valid = codePoint > 0 && codePoint <= 0x10_ffff && (codePoint < 0xd8_00 || codePoint > 0xdf_ff)

  return {
    character: valid ? String.fromCodePoint(codePoint) : '\ufffd',
    end: text[digitsEnd] === ';' ? digitsEnd + 1 : digitsEnd
  }
}

/**
 * The named reference at `start`, just after its `&`. With a semicolon it names any reference this
 * table knows. Without one, only a legacy name such as `nbsp` decodes, and in an attribute value only
 * when no letter, digit or `=` follows it, as browsers read it.
 */
const namedCharacterReference = (text: string, start: number, context: ReferenceContext): CharacterReference | null => {
  const limit = Math.min(text.length, start + maxCharacterReferenceLength)
  let nameEnd = start

  while (nameEnd < limit && alphanumeric.test(text[nameEnd] ?? '')) nameEnd++

  const named = text[nameEnd] === ';' ? namedCharacterReferences.get(text.slice(start, nameEnd)) : undefined

  if (named !== undefined) return { character: named, end: nameEnd + 1 }

  const legacy = legacyCharacterReferences.find(name => text.startsWith(name, start))

  if (legacy === undefined) return null

  const end = start + legacy.length
  const next = text[end] ?? ''

  if (context === 'attribute' && (alphanumeric.test(next) || next === '=')) return null

  return { character: namedCharacterReferences.get(legacy) ?? '', end }
}

/**
 * Decode the character references in static HTML, such as `&#32;` or `&thinsp;`, the way a browser
 * reads them in an attribute value or in text. Numeric, legacy and space references decode; other
 * text stays as written. Each character is read a bounded number of times, so decoding is linear.
 */
const decodeCharacterReferences = (text: string, context: ReferenceContext): string => {
  let decoded = ''
  let copied = 0
  let ampersand = text.indexOf('&')

  while (ampersand !== -1) {
    const reference =
      text[ampersand + 1] === '#'
        ? numericCharacterReference(text, ampersand + 2)
        : namedCharacterReference(text, ampersand + 1, context)

    if (reference) {
      decoded += text.slice(copied, ampersand) + reference.character
      copied = reference.end
    }

    ampersand = text.indexOf('&', reference ? reference.end : ampersand + 1)
  }

  return decoded + text.slice(copied)
}

/**
 * Whether markup holds no visible text outside its tags, once character references such as `&#32;`
 * decode. Each text run decodes as written, so whitespace or a tag between `&` and `#32;` doesn't make
 * a reference. Every character belongs to one run, so the check stays linear.
 */
const textContentIsEmpty = (inner: string): boolean => {
  if (hiddenLabelMarkers.some(marker => inner.includes(marker))) return false

  let depth = 0
  let runStart = 0

  for (let index = 0; index <= inner.length; index++) {
    const char = inner.charAt(index)

    if (index === inner.length || char === '<') {
      if (depth === 0 && decodeCharacterReferences(inner.slice(runStart, index), 'text').trim() !== '') return false

      depth++
    } else if (char === '>' && depth > 0) {
      depth--

      if (depth === 0) runStart = index + 1
    }
  }

  return true
}

/** Index of `</name>` in a bounded window, skipping longer names such as `</abbr` for `a`; -1 when absent. */
const closingTagIndex = (window: string, name: string): number => {
  const opener = `</${name}`
  let close = window.indexOf(opener)

  while (close !== -1) {
    const next = window[close + opener.length]

    if (next === '>' || isWhitespace(next)) return close

    close = window.indexOf(opener, close + opener.length)
  }

  return -1
}

const childrenOf = (code: string, tag: ScannedTag): string | null => {
  if (tag.selfClosing) return ''

  const window = code.slice(tag.openEnd, Math.min(code.length, tag.openEnd + maxChildrenWindow))
  const close = closingTagIndex(window, tag.name)

  return close === -1 ? null : window.slice(0, close)
}

const lacksAccessibleName = (code: string, tag: ScannedTag): boolean => {
  if (tag.spread || hasAttribute(tag, accessibleNameAttributes)) return false

  const inner = childrenOf(code, tag)

  return inner !== null && textContentIsEmpty(inner)
}

const suggestionFor = (component: LumenComponentSnapshot, framework: LumenFramework): string => {
  const tagName = component.frameworkDetails.elements.tagName

  if (framework !== 'elements') return `Use <${component.name}> from ${frameworkPackages[framework]}.`

  return tagName
    ? `Use <${tagName}> after defineLumenElements().`
    : `Use ${component.name} from ${frameworkPackages.elements}.`
}

const checkImports = (context: ValidationContext): void => {
  for (const { source, start } of context.imports.sources) {
    const target = sourceFramework(source)

    if (!target || target === context.framework) continue

    const fatal = target === 'astro' || (context.framework === 'astro' && target === 'elements')

    context.report(start, {
      message: `${source} targets ${target}, but this snippet is ${context.framework}.`,
      ruleId: 'framework-package-mismatch',
      severity: fatal ? 'error' : 'warning',
      suggestion: `Import from ${frameworkPackages[context.framework]} instead.`
    })
  }
}

const reactOnlyParts = new Set([
  'DialogDescription',
  'IconButton',
  'TableBody',
  'TableHeader',
  'TableRow',
  'TabsContent'
])

const isAvailablePart = (context: ValidationContext, name: string, source: string): boolean => {
  const framework = sourceFramework(source) ?? context.framework
  return (
    context.index.reactParts.has(name) &&
    (framework === 'react' || (framework === 'astro' && !reactOnlyParts.has(name)))
  )
}

const resolveTag = (context: ValidationContext, tag: ScannedTag): ResolvedTag | 'part' | 'unknown' | null => {
  const elements = context.framework === 'elements'
  const binding = elements ? null : lumenImportBinding(context.imports, tag.name)
  const name = elements ? tag.name : (binding?.imported ?? null)

  if (name === null || (elements && !name.startsWith('lumen-'))) return null

  const component = elements ? context.index.byTagName.get(name) : context.index.byName.get(name)

  if (component) return { component, detail: component.frameworkDetails[context.framework] }

  // Compound parts carry their own props; the catalog checks apply to the component, not its parts.
  // Astro ships its parts, such as StepsItem and TableCell, under the React part names.
  return binding && isAvailablePart(context, name, binding.source) ? 'part' : 'unknown'
}

const voidElements = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr'
])

/** Elements whose text children aren't rendered or exposed, so text written into them names nothing. */
const noTextElements = new Set([...voidElements, 'iframe', 'picture', 'select', 'svg', 'template'])

interface TagPairs {
  /** Each element's closing tag start, by its opening tag start. */
  closes: Map<number, number>
  /** The opening tag starts of elements that hold nothing. */
  empty: Set<number>
}

/**
 * The closing tag of each element, by the start of its opening tag, in one pass over the scanned tags.
 * A closing tag ends the innermost open element of its name, so nested namesakes pair up, and the
 * scan leaves out comments, attribute values and raw text. Void elements hold nothing. JSX and Astro
 * close any element written with `/>`. Elements markup is HTML: names ignore case, and `/>` closes
 * only SVG and MathML elements, so a `<span />` stays open there.
 */
const pairClosingTags = (markup: MarkupScan, framework: LumenFramework): TagPairs => {
  const html = framework === 'elements'
  const key = (name: string) => (html ? name.toLowerCase() : name)
  const open = new Map<string, number[]>()
  const closes = new Map<number, number>()
  const empty = new Set<number>()
  const isOpen = (name: string) => (open.get(name)?.length ?? 0) > 0
  let index = 0

  const openTagsBefore = (position: number): void => {
    for (let tag = markup.tags[index]; tag && tag.start < position; tag = markup.tags[++index]) {
      const name = key(tag.name)
      const foreign = name === 'svg' || name === 'math' || isOpen('svg') || isOpen('math')

      if (voidElements.has(name.toLowerCase()) || (tag.selfClosing && (!html || foreign))) {
        empty.add(tag.start)

        continue
      }

      const stack = open.get(name)

      if (stack) stack.push(tag.start)
      else open.set(name, [tag.start])
    }
  }

  for (const close of markup.closingTags) {
    openTagsBefore(close.start)

    const start = open.get(key(close.name))?.pop()

    if (start !== undefined) closes.set(start, close.start)
  }

  openTagsBefore(Number.POSITIVE_INFINITY)

  return { closes, empty }
}

/** Groups wrapper scopes by the native child they expect: a tag name, plus its required attribute. */
const nativeChildKey = (tag: string, attribute = ''): string => `${tag} ${attribute}`

/** Groups wrapper scopes by a marker attribute alone; no tag is named `*`. */
const markerKey = (attribute: string): string => nativeChildKey('*', attribute)

/** The innermost template around a tag, or -1 outside every template. */
const templateOf = (context: ValidationContext, tag: ScannedTag): number => context.templates.get(tag.start) ?? -1

/**
 * The innermost `<template>` around each tag, by tag start; tags outside every template are absent.
 * Template content is a separate tree, so a querySelector outside it never finds what it holds.
 * Templates nest, so one pass with a stack of open templates reads each tag once; a template without
 * its closing tag holds the rest of the snippet.
 */
const templateOwners = (markup: MarkupScan, pairs: TagPairs, framework: LumenFramework): Map<number, number> => {
  const owners = new Map<number, number>()
  const open: { end: number; start: number }[] = []

  for (const tag of markup.tags) {
    while ((open.at(-1)?.end ?? Number.POSITIVE_INFINITY) <= tag.start) open.pop()

    const owner = open.at(-1)

    if (owner) owners.set(tag.start, owner.start)

    const name = framework === 'elements' ? tag.name.toLowerCase() : tag.name

    if (name === 'template' && !pairs.empty.has(tag.start))
      open.push({ end: pairs.closes.get(tag.start) ?? Number.POSITIVE_INFINITY, start: tag.start })
  }

  return owners
}

const openNativeChildScope = (context: ValidationContext, tag: ScannedTag, component: LumenComponentSnapshot): void => {
  const children = nativeChildContracts[context.framework][component.name]

  if (!children || context.emptyElements.has(tag.start)) return

  const scope: NativeChildScope = {
    children,
    end: context.elementCloses.get(tag.start) ?? context.code.length,
    firstMarked: new Map(),
    start: tag.openEnd,
    template: templateOf(context, tag)
  }

  context.nativeChildScopes.push(scope)

  const markers = children.flatMap(child => (child.attribute === undefined ? [] : [markerKey(child.attribute)]))

  for (const key of new Set([...children.map(child => nativeChildKey(child.tag, child.attribute)), ...markers])) {
    const stack = context.nativeChildStacks.get(key)

    if (stack) stack.push(scope)
    else context.nativeChildStacks.set(key, [scope])
  }
}

const matchesNativeChild = (tag: ScannedTag, child: NativeChildContract): boolean =>
  child.tag === tag.name &&
  (child.attribute === undefined || tag.attributes.some(entry => entry.name === child.attribute)) &&
  (child.type === undefined ||
    tag.attributes.some(entry => entry.name === 'type' && attributeText(entry).trim().toLowerCase() === child.type))

/** The innermost open wrapper scope on a contract's stack that contains this tag. */
const openScopeAt = (context: ValidationContext, key: string, tag: ScannedTag): NativeChildScope | undefined => {
  const stack = context.nativeChildStacks.get(key)

  if (!stack) return undefined

  // Tags arrive in document order, so a wrapper that ended before this tag never contains a later one.
  while ((stack.at(-1)?.end ?? Number.POSITIVE_INFINITY) <= tag.start) stack.pop()

  const scope = stack.at(-1)

  return scope && scope.start <= tag.start ? scope : undefined
}

/**
 * Record, per wrapper, the first element carrying each marker it looks up, whatever its tag: the
 * wrapper's querySelector takes that one. Elements in a template inside the wrapper don't count.
 */
const noteMarkedElement = (context: ValidationContext, tag: ScannedTag): void => {
  for (const entry of tag.attributes) {
    const scope = openScopeAt(context, markerKey(entry.name), tag)

    if (scope && !scope.firstMarked.has(entry.name) && templateOf(context, tag) === scope.template)
      scope.firstMarked.set(entry.name, tag.start)
  }
}

/**
 * The innermost wrapper whose contract requires this native child, with the matching contract. Scopes
 * are kept per contract, so each lookup costs one stack check per candidate contract instead of a
 * walk through every open wrapper.
 */
const requiredNativeChild = (
  context: ValidationContext,
  tag: ScannedTag
): { child: NativeChildContract; scope: NativeChildScope } | undefined => {
  let innermost = openScopeAt(context, nativeChildKey(tag.name), tag)

  for (const entry of tag.attributes) {
    const scope = openScopeAt(context, nativeChildKey(tag.name, entry.name), tag)

    if (scope && (!innermost || scope.start > innermost.start)) innermost = scope
  }

  const child = innermost?.children.find(contract => matchesNativeChild(tag, contract))

  return innermost && child ? { child, scope: innermost } : undefined
}

/** Part starts in document order, grouped by the innermost template around them, -1 for none. */
type PartPositions = ReadonlyMap<number, readonly number[]>

/** Start offsets of the tags that carry an attribute, grouped by template; tags arrive in document order. */
const partPositions = (
  tags: readonly ScannedTag[],
  name: string,
  templates: ReadonlyMap<number, number>
): PartPositions => {
  const groups = new Map<number, number[]>()

  for (const tag of tags.filter(candidate => hasAttribute(candidate, [name]))) {
    const template = templates.get(tag.start) ?? -1
    const group = groups.get(template)

    if (group) group.push(tag.start)
    else groups.set(template, [tag.start])
  }

  return groups
}

/** The index of the first sorted position at or after start, found by binary search. */
const lowerBound = (positions: readonly number[], start: number): number => {
  let low = 0
  let high = positions.length

  while (low < high) {
    const middle = (low + high) >>> 1

    if ((positions[middle] ?? start) < start) low = middle + 1
    else high = middle
  }

  return low
}

/** The first sorted position in [start, end). */
const firstPositionWithin = (positions: readonly number[], start: number, end: number): number | undefined => {
  const position = positions[lowerBound(positions, start)]

  return position !== undefined && position < end ? position : undefined
}

const hasPositionWithin = (positions: readonly number[], start: number, end: number): boolean =>
  firstPositionWithin(positions, start, end) !== undefined

/**
 * An attribute's text as the page reads it: a static value with its character references decoded, or
 * the string an expression holds as written. A missing or bare attribute reads as empty.
 */
const attributeText = (entry: TagAttribute | undefined): string => {
  const value = entry?.value ?? ''

  return entry?.expression ? value : decodeCharacterReferences(value, 'attribute')
}

/**
 * Whether an attribute can supply a name: a nonempty static value, or an expression whose value
 * the validator can't know. An empty or bare attribute names nothing.
 */
const mayName = (entry: TagAttribute | undefined): boolean =>
  entry !== undefined && (entry.expression || attributeText(entry).trim() !== '')

const isoDate = /^\d{4}-\d{2}-\d{2}$/u

/** Whether text is a real calendar date that a native date input keeps, as Lumen Core parses it. */
const isCalendarDate = (text: string): boolean => {
  if (!isoDate.test(text) || text.startsWith('0000-')) return false

  const date = new Date(`${text}T00:00:00.000Z`)

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === text
}

/**
 * Whether the DatePicker enhancer writes text into its value element: the chosen date, or else the
 * input's placeholder. An empty or missing placeholder falls back to the default prompt, while a
 * blank one replaces it with nothing visible. Expressions may supply either.
 */
const datePickerValueHasText = (input: ScannedTag): boolean => {
  const attribute = (name: string) => input.attributes.find(entry => entry.name === name)
  // Only the value attribute sets an HTML input's value; a date input drops one that isn't a real date.
  const value = attribute('value')

  if (value?.expression || isCalendarDate(attributeText(value))) return true

  const placeholder = attribute('placeholder')
  const prompt = attributeText(placeholder)

  return !placeholder || placeholder.expression || prompt === '' || prompt.trim() !== ''
}

/** Whether a static attribute keeps an element's text out of its parent's accessible name. */
const hiddenFromName = (tag: ScannedTag): boolean =>
  tag.attributes.some(
    entry =>
      !entry.expression &&
      (entry.name === 'hidden' ||
        (entry.name === 'aria-hidden' && attributeText(entry).trim().toLowerCase() === 'true'))
  )

/** Whether an element can hold others: void elements, and those `/>` closes, wrap nothing. */
const wrapsContent = (context: ValidationContext, tag: ScannedTag): boolean => !context.emptyElements.has(tag.start)

/**
 * Whether the value element, or an element around it inside the trigger, keeps its text out of the
 * name. Closing tags are paired once for the whole snippet, so each element inside the trigger costs
 * one lookup; an element whose closing tag is missing stays open.
 */
const valueHiddenFromName = (context: ValidationContext, trigger: ScannedTag, value: ScannedTag): boolean => {
  if (hiddenFromName(value)) return true

  const { tags, tagStarts } = context.datePickerParts

  for (let index = lowerBound(tagStarts, trigger.openEnd); index < tags.length; index++) {
    const tag = tags[index]

    if (!tag || tag.start >= value.start) break

    if (!wrapsContent(context, tag) || !hiddenFromName(tag)) continue

    const close = context.elementCloses.get(tag.start)

    if (close === undefined || close > value.start) return true
  }

  return false
}

/**
 * Whether an element around the trigger closes before the value. HTML then closes the trigger too, so
 * the value ends up outside it. Only closing tags inside the trigger's bounded content are read.
 */
const valueLeavesTrigger = (context: ValidationContext, trigger: ScannedTag, value: ScannedTag): boolean => {
  const { closeOpens, closeStarts } = context.datePickerParts

  for (let index = lowerBound(closeStarts, trigger.openEnd); index < closeStarts.length; index++) {
    const close = closeStarts[index]

    if (close === undefined || close >= value.start) break

    const open = closeOpens.get(close)

    if (open !== undefined && open < trigger.start) return true
  }

  return false
}

/**
 * Whether the DatePicker enhancer can name its trigger. It binds only a picker that holds a marked
 * native input, a control and a popover. It then writes the chosen date or a prompt into a value
 * element, and moves the input's id and ARIA labels to the trigger.
 */
const datePickerNamesTrigger = (context: ValidationContext, scope: NativeChildScope, trigger: ScannedTag): boolean => {
  const input = scope.labelSource
  const { controls, popovers, values, valueStarts } = context.datePickerParts
  // The enhancer's querySelector doesn't look inside a template within the picker.
  const parts = (groups: PartPositions) => groups.get(scope.template) ?? []

  if (
    !input ||
    !hasPositionWithin(parts(controls), scope.start, scope.end) ||
    !hasPositionWithin(parts(popovers), scope.start, scope.end)
  )
    return false

  // The enhancer fills the picker's first value element, which names the trigger only from inside it,
  // with text, and while assistive technology can read it. The trigger ends at its paired closing tag,
  // so a closing tag inside a comment doesn't end it; only its bounded content is read.
  const close = context.elementCloses.get(trigger.start)
  const start = firstPositionWithin(parts(valueStarts), scope.start, scope.end)
  const value = start === undefined ? undefined : values.get(start)

  if (
    close !== undefined &&
    value !== undefined &&
    !noTextElements.has(value.name.toLowerCase()) &&
    value.start >= trigger.openEnd &&
    value.start < Math.min(close, trigger.openEnd + maxChildrenWindow) &&
    datePickerValueHasText(input) &&
    !valueLeavesTrigger(context, trigger, value) &&
    !valueHiddenFromName(context, trigger, value)
  )
    return true

  if (['aria-label', 'aria-labelledby'].some(name => mayName(input.attributes.find(entry => entry.name === name))))
    return true

  const id = input.attributes.find(entry => entry.name === 'id')

  return id !== undefined && context.labelTargets.has(attributeText(id))
}

/**
 * A label's content without its hidden descendants, which add nothing to the name it gives. Null when
 * its closing tag is missing, so its content is unknown. Labels don't nest, so each tag is read once.
 */
const exposedLabelContent = (
  context: ValidationContext,
  tags: readonly ScannedTag[],
  labelIndex: number
): string | null => {
  const { code, elementCloses: closes } = context
  const label = tags[labelIndex]
  const end = label ? closes.get(label.start) : undefined

  if (!label || end === undefined) return null

  let content = ''
  let position = label.openEnd

  for (let index = labelIndex + 1; index < tags.length; index++) {
    const tag = tags[index]

    if (!tag || tag.start >= end) break

    if (tag.start < position || !hiddenFromName(tag)) continue

    content += code.slice(position, tag.start)

    position = wrapsContent(context, tag) ? Math.min(end, closes.get(tag.start) ?? end) : tag.openEnd
  }

  return content + code.slice(position, end)
}

/**
 * Ids that a native label's for attribute targets, or its htmlFor prop in React. HTML has no htmlFor
 * attribute, and other elements' for doesn't label, including lumen-label, which only styles its
 * text. A label with no exposed text supplies no name, so it doesn't count; expressions, visually
 * hidden text and unread content may name.
 */
const labelTargets = (context: ValidationContext, tags: readonly ScannedTag[]): Set<string> => {
  const targets = new Set<string>()
  const attributes = context.framework === 'react' ? ['for', 'htmlFor'] : ['for']
  // The end of the last label whose content was read. A label nested in it counts as named, so
  // overlapping content is read once.
  let readUntil = -1

  for (const [index, tag] of tags.entries()) {
    if (tag.name !== 'label') continue

    const ids = tag.attributes.filter(entry => attributes.includes(entry.name)).map(attributeText)

    if (!ids.some(id => id !== '')) continue

    const named =
      tag.spread || accessibleNameAttributes.some(name => mayName(tag.attributes.find(entry => entry.name === name)))

    if (!named && tag.start >= readUntil) {
      const content = exposedLabelContent(context, tags, index)

      readUntil = context.elementCloses.get(tag.start) ?? readUntil

      if (content !== null && textContentIsEmpty(content)) continue
    }

    for (const id of ids) if (id !== '') targets.add(id)
  }

  return targets
}

// --- Removed APIs and icon names ------------------------------------------------------------------
// The snapshot pairs the Lumen 6 doctor replacement tables with both versioned migration contracts.

const maxIconSuggestionLookups = 20
const maxQuotedValueLength = 80

const quoted = (value: string): string =>
  value.length > maxQuotedValueLength ? `${value.slice(0, maxQuotedValueLength)}…` : value

const reportRemovedPropValue = (
  context: ValidationContext,
  component: LumenComponentSnapshot,
  entry: TagAttribute & { value: string }
): boolean => {
  if (component.name !== 'Card' || entry.name !== 'variant' || entry.value !== 'glass') return false

  context.report(entry.start, {
    component: component.name,
    message: 'Card variant="glass" was removed in Lumen 6.',
    ruleId: 'removed-api',
    severity: 'error',
    suggestion: 'Use the glass prop instead: glass, glass="subtle" or glass="strong".'
  })

  return true
}

const iconSuggestions = (context: ValidationContext, key: string, pack: LumenIconPack): string[] => {
  const cacheKey = `${pack}:${key}`
  const cached = context.iconSuggestions.get(cacheKey)

  if (cached) return cached

  const suggestions =
    context.iconSuggestions.size < maxIconSuggestionLookups ? nearestIconNames(key, pack, context.data) : []

  context.iconSuggestions.set(cacheKey, suggestions)

  return suggestions
}

const checkIconAttribute = (
  context: ValidationContext,
  component: LumenComponentSnapshot,
  entry: TagAttribute & { value: string },
  reportUnknown: boolean
): void => {
  const status = iconNameStatus(entry.value, context.data)
  const written = `${entry.name}="${quoted(entry.value)}"`

  if (status.kind === 'removed') {
    context.report(entry.start, {
      component: component.name,
      message: `${component.name} ${written} uses an icon name Lumen 6 removed.`,
      ruleId: 'removed-api',
      severity: 'error',
      suggestion: `Use ${entry.name}="${status.replacement}".`
    })

    return
  }

  if (!reportUnknown || status.kind !== 'unknown') return

  const suggestions = iconSuggestions(context, status.key, status.pack)
  const lookup = 'Confirm the canonical name with lumen_search_icons.'

  context.report(entry.start, {
    component: component.name,
    message: `${component.name} ${written} is not in the bundled ${status.catalog} icon catalog.`,
    ruleId: 'unknown-icon',
    // Brand names depend on the installed Font Awesome Free release and registerLumenBrandIcons().
    severity: status.pack === 'brand' ? 'warning' : 'error',
    suggestion:
      suggestions.length > 0
        ? `Did you mean ${suggestions.map(name => `name="${name}"`).join(', ')}? ${lookup}`
        : `${lookup} Icons with unknown names render nothing.`
  })
}

const checkRemovedMarkup = (context: ValidationContext, tag: ScannedTag, component: LumenComponentSnapshot): void => {
  for (const entry of tag.attributes) {
    const { value } = entry

    if (component.name === 'PhoneInput' && entry.name === 'countries') {
      context.report(entry.start, {
        component: component.name,
        message: 'The PhoneInput countries prop was removed in Lumen 6.',
        ruleId: 'removed-api',
        severity: 'error',
        suggestion: 'Pass countryOptions with LumenPhoneCountry entries instead.'
      })
    } else if (value !== null && (entry.name === 'icon' || (component.name === 'Icon' && entry.name === 'name'))) {
      checkIconAttribute(context, component, { ...entry, value }, entry.name === 'name')
    }
  }
}

const removedExportSuggestion = (removed: LumenRemovedExportSnapshot): string => {
  const { importName, note, replacement, replacementModule } = removed

  if (importName === undefined || replacement === undefined || replacementModule === undefined) {
    return removed.guidance ?? 'Remove the import; lumen_get_migration lists the Lumen 6 replacements.'
  }

  const binding = removed.typeOnly ? `type ${importName}` : importName
  const use = replacement === importName ? '' : ` and use ${replacement}`

  return `Import ${binding} from ${replacementModule}${use} instead.${note ? ` ${note}` : ''}`
}

interface RemovedImport {
  version: 6 | 7
  suggestion: string
}

const removedExportCache = new WeakMap<LumenData, Map<string, RemovedImport>>()

// Beyond the release contract, doctor checks additional type-only imports and the
// Elements /define entry, which used to expose the same constructors as the root.
const movedPhoneTypes = ['LumenPhoneCountry', 'LumenPhoneCountryOptions', 'LumenPhoneNumber']
const movedTypesV7 = [
  ...movedPhoneTypes.map(name => `@santi020k/lumen-core#${name}`),
  ...[...movedPhoneTypes, 'LumenIconName', 'LumenPhoneInputProps'].map(name => `@santi020k/lumen-react-native#${name}`)
]

const v7ImportSuggestion = (source: string, name: string, guidance: ReadonlyMap<string, string>): string => {
  const migration = (id: string): string => guidance.get(id) ?? 'Check lumen_get_migration for the Lumen 7 replacement.'

  if (source === '@santi020k/lumen') return migration('retired-v5-migration')

  if (source === '@santi020k/lumen-elements') {
    const phone = name.includes('Phone') || name === 'LumenCountryFlagElement'
    const register = phone ? 'defineLumenPhoneElements' : 'defineLumenChartElements'

    return `Import ${name} from ${source}/${phone ? 'phone' : 'charts'}. Use ${register} from the same subpath for synchronous registration.`
  }

  if (source === '@santi020k/lumen-react-native') {
    if (name.includes('Icon')) return reactNativeIconMigration
    if (name === 'resolveLumenPhoneNumber')
      return 'For native code, import resolveLumenPhoneNumber from @santi020k/lumen-core/phone. For shared web code, await loadLumenPhoneEngine from @santi020k/lumen-react-native/phone and call its resolveLumenPhoneNumber.'

    return migration('react-native-phone-subpath')
  }

  if (name === 'getLumenPhoneFlagSource') return migration('phone-flags-on-demand')

  return migration(name.includes('Icon') ? 'icons-on-demand' : 'core-phone-subpath')
}

const removedExportIndex = (data: LumenData): Map<string, RemovedImport> => {
  const cached = removedExportCache.get(data)

  if (cached) return cached

  const index = new Map<string, RemovedImport>()
  for (const entry of data.removalsV6.exports)
    index.set(`${entry.module}#${entry.name}`, { suggestion: removedExportSuggestion(entry), version: 6 })

  const guidance = new Map(data.migrationV7.changes.map(change => [change.id, change.migration]))
  for (const key of [...data.migrationV7.removedExports, ...movedTypesV7]) {
    const [source, name] = key.split('#')
    if (!source || !name) continue

    const removal: RemovedImport = { suggestion: v7ImportSuggestion(source, name, guidance), version: 7 }

    index.set(key, removal)
    if (source === '@santi020k/lumen-elements') index.set(`${source}/define#${name}`, removal)
  }

  removedExportCache.set(data, index)

  return index
}

/**
 * Names other libraries export that Lumen doesn't, such as DialogContent or useTheme, imported from a
 * Lumen package. The suggestion gives the Lumen form, so the next attempt is right without a lookup.
 */
const checkTranslatedImports = (context: ValidationContext): void => {
  for (const { imported, source, start } of context.imports.specifiers) {
    if (!isLumenSource(source) || context.index.byName.has(imported) || isAvailablePart(context, imported, source))
      continue

    if (reactOnlyParts.has(imported)) {
      context.reportedImports.add(imported)
      context.report(start, {
        message: `${source} has no ${imported} export.`,
        ruleId: 'unknown-component',
        severity: 'error',
        suggestion: 'This part is available in Lumen React. Use the documented composition for this adapter.'
      })
      continue
    }

    const translation = translationFor(imported)

    if (!translation) continue

    context.reportedImports.add(imported)

    context.report(start, {
      message: `${source} has no ${imported} export.`,
      ruleId: 'unknown-component',
      severity: 'error',
      suggestion: translationText(translation)
    })
  }
}

const checkRemovedImports = (context: ValidationContext): void => {
  const removedExports = removedExportIndex(context.data)
  const { modules, renames } = context.data.removalsV6.iconExports

  for (const { imported, source, start } of context.imports.specifiers) {
    const removed = removedExports.get(`${source}#${imported}`)
    const renamed = modules.includes(source) && Object.hasOwn(renames, imported) ? renames[imported] : undefined

    if (removed) {
      context.report(start, {
        message: `${imported} was removed from ${source} in Lumen ${removed.version}.`,
        ruleId: 'removed-api',
        severity: 'error',
        suggestion: removed.suggestion
      })
    } else if (renamed !== undefined) {
      context.report(start, {
        message: `The ${imported} icon export was renamed in Lumen 6.`,
        ruleId: 'removed-api',
        severity: 'error',
        suggestion: `Import ${renamed} from ${source} instead.`
      })
    }
  }
}

const checkPropValue = (
  context: ValidationContext,
  component: LumenComponentSnapshot,
  entry: TagAttribute & { value: string }
): void => {
  if (reportRemovedPropValue(context, component, entry)) return

  const values = cachedAllowedValues(context, component).get(entry.name)

  if (!values || values.includes(entry.value)) return

  context.report(entry.start, {
    component: component.name,
    message: `${component.name} ${entry.name}="${entry.value}" is not a supported value.`,
    ruleId: 'invalid-prop-value',
    severity: 'error',
    suggestion: `Use one of: ${values.map(value => `"${value}"`).join(', ')}.`
  })
}

const checkPropValues = (context: ValidationContext, tag: ScannedTag, component: LumenComponentSnapshot): void => {
  for (const entry of tag.attributes) {
    const { value } = entry

    if (value !== null) checkPropValue(context, component, { ...entry, value })
  }
}

const checkRequiredProps = (context: ValidationContext, tag: ScannedTag, resolved: ResolvedTag): void => {
  const { component, detail } = resolved
  const propNames = detail.props.map(prop => prop.name)
  const hasUnionProps = new Set(propNames).size !== propNames.length

  if (context.framework === 'elements' || tag.spread || hasUnionProps) return

  const missing = detail.props.filter(
    prop => !prop.optional && !hasAttribute(tag, [prop.name]) && !(prop.name === 'children' && !tag.selfClosing)
  )

  for (const prop of missing) {
    context.report(tag.start, {
      component: component.name,
      message: `${component.name} requires the ${prop.name} prop.`,
      ruleId: 'missing-required-prop',
      severity: 'error',
      suggestion: `Pass ${prop.name} (${prop.type}).`
    })
  }
}

const reportMissingAlt = (context: ValidationContext, tag: ScannedTag, label: string): void => {
  if (tag.spread || hasAttribute(tag, ['alt'])) return

  context.report(tag.start, {
    message: `${label} needs alt text.`,
    ruleId: 'missing-alt',
    severity: 'error',
    suggestion: 'Describe the image, or pass alt="" when it is decorative.'
  })
}

const reportMissingName = (context: ValidationContext, tag: ScannedTag, label: string): void => {
  if (!lacksAccessibleName(context.code, tag)) return

  context.report(tag.start, {
    message: `${label} has no accessible name.`,
    ruleId: 'missing-accessible-name',
    severity: 'warning',
    suggestion: 'Add visible text, VisuallyHidden text, or aria-label.'
  })
}

const checkWrapperNamedChildren = (context: ValidationContext): void => {
  for (const scope of context.nativeChildScopes) {
    const tag = scope.namedChild

    if (tag && !datePickerNamesTrigger(context, scope, tag)) reportMissingName(context, tag, `<${tag.name}>`)
  }
}

/** Whether a component's contract names a prop, as a typed prop, an attribute row or a plain attribute. */
const componentHasProp = (resolved: ResolvedTag, prop: string): boolean =>
  resolved.detail.props.some(entry => entry.name === prop) ||
  resolved.component.apiReference.some(row => apiAttributeNames(row.attribute).includes(prop)) ||
  (resolved.detail.attributes ?? []).some(attribute => attribute === prop || attribute.startsWith(`${prop}=`))

/** Props other libraries' versions of a component take, such as onCheckedChange, with the Lumen form. */
const checkTranslatedProps = (context: ValidationContext, tag: ScannedTag, resolved: ResolvedTag): void => {
  for (const entry of tag.attributes) {
    const translation = propTranslationFor(resolved.component.name, entry.name)

    if (!translation || componentHasProp(resolved, entry.name)) continue

    const values = translation.valuesOf
      ? cachedAllowedValues(context, resolved.component).get(translation.valuesOf)
      : undefined
    const valueList = values ? ` ${translation.valuesOf}: ${values.map(value => `"${value}"`).join(', ')}.` : ''

    context.report(entry.start, {
      component: resolved.component.name,
      message: `${resolved.component.name} has no ${entry.name} prop.`,
      ruleId: 'unknown-prop',
      severity: 'warning',
      suggestion: `${translationText(translation)}${valueList}`
    })
  }
}

/** Every prop or attribute name a component's contract documents for the snippet's framework. */
const contractPropNames = (resolved: ResolvedTag): Set<string> =>
  new Set([
    ...resolved.detail.props.map(prop => prop.name),
    ...resolved.component.apiReference.flatMap(row => apiAttributeNames(row.attribute)),
    ...(resolved.detail.attributes ?? []).map(attribute => {
      const equals = attribute.indexOf('=')

      return equals === -1 ? attribute : attribute.slice(0, equals)
    })
  ])

/**
 * Invented props that sit one or two edits from a documented one, such as `variants` or
 * `onValueChang`. Browser and framework attributes and translated names are left to other checks,
 * so the correction names only a prop the contract actually has.
 */
const checkInventedProps = (context: ValidationContext, tag: ScannedTag, resolved: ResolvedTag): void => {
  let documented: Set<string> | undefined

  for (const entry of tag.attributes) {
    if (
      isPassThroughAttribute(entry.name) ||
      propTranslationFor(resolved.component.name, entry.name) ||
      componentHasProp(resolved, entry.name)
    )
      continue

    documented ??= contractPropNames(resolved)

    const [closest] = nearestNames(entry.name, documented, 1)

    if (!closest) continue

    const values = cachedAllowedValues(context, resolved.component).get(closest)
    const valueList = values ? ` Values: ${values.map(value => `"${value}"`).join(', ')}.` : ''

    context.report(entry.start, {
      component: resolved.component.name,
      message: `${resolved.component.name} has no ${entry.name} prop.`,
      ruleId: 'unknown-prop',
      severity: 'warning',
      suggestion: `Did you mean ${closest}? Rename ${entry.name} to ${closest}.${valueList}`
    })
  }
}

const checkComponentTag = (context: ValidationContext, tag: ScannedTag, resolved: ResolvedTag): void => {
  const { component, detail } = resolved

  context.checked.add(component.name)

  context.usesRuntimeComponent ||= context.framework === 'astro' && detail.behavior?.mode === 'runtime'

  context.usesElements ||= context.framework === 'elements'

  checkPropValues(context, tag, component)

  checkTranslatedProps(context, tag, resolved)

  checkInventedProps(context, tag, resolved)

  checkRequiredProps(context, tag, resolved)

  if (component.name === 'Image' && !detail.props.some(prop => prop.name === 'alt'))
    reportMissingAlt(context, tag, 'Image')

  if (labelledComponents.has(component.name)) reportMissingName(context, tag, component.name)

  checkRemovedMarkup(context, tag, component)
}

interface HandRolledMatch {
  component: LumenComponentSnapshot
  entry: TagAttribute
  token: string
}

const handRolledComponent = (context: ValidationContext, tag: ScannedTag): HandRolledMatch | null => {
  for (const entry of tag.attributes.filter(attribute => classAttributes.has(attribute.name))) {
    for (const token of classTokens(entry.raw).filter(
      candidate => candidate.startsWith('ui-') && !candidate.includes('__')
    )) {
      const modifier = token.indexOf('--')
      const component = context.index.byKebab.get(token.slice(3, modifier === -1 ? undefined : modifier))

      if (component) return { component, entry, token }
    }
  }

  return null
}

const nativeEquivalent = (context: ValidationContext, tag: ScannedTag): LumenComponentSnapshot | undefined => {
  const type = tag.attributes.find(entry => entry.name === 'type')?.value?.toLowerCase() ?? 'text'
  const name = tag.name === 'input' ? inputTypeComponents[type] : nativeElementComponents[tag.name]

  return name ? context.index.byName.get(name) : undefined
}

const checkNativeElement = (context: ValidationContext, tag: ScannedTag): void => {
  const handRolled = handRolledComponent(context, tag)

  const required = requiredNativeChild(context, tag)

  // The wrapper takes the first element carrying a child's marker, whatever its tag, so a later one
  // isn't the child it labels or names.
  const marker = required?.child.attribute
  const first = marker !== undefined && required?.scope.firstMarked.get(marker) === tag.start

  if (required?.child.labelsNamedChild && first) required.scope.labelSource = tag

  // The wrapper can name only that child, so its name check waits for the whole wrapper.
  const namedByWrapper = required?.child.namedByWrapper === true && first

  if (required && namedByWrapper) required.scope.namedChild = tag

  if (tag.name === 'img') reportMissingAlt(context, tag, '<img>')

  if (tag.name === 'button' && !namedByWrapper) reportMissingName(context, tag, '<button>')

  if (handRolled) {
    context.report(handRolled.entry.start, {
      component: handRolled.component.name,
      message: `<${tag.name}> recreates ${handRolled.component.name} with the ${handRolled.token} class.`,
      ruleId: 'hand-rolled-component',
      severity: 'error',
      suggestion: suggestionFor(handRolled.component, context.framework)
    })

    return
  }

  if (required) return

  const component = nativeEquivalent(context, tag)

  if (!component) return

  context.report(tag.start, {
    component: component.name,
    message: `Native <${tag.name}> has a Lumen equivalent: ${component.name}.`,
    ruleId: 'native-element',
    severity: 'warning',
    suggestion: `${suggestionFor(component, context.framework)} Reuse a project component built on Lumen when it covers this interaction. Keep native controls for required platform behavior, compound children, or progressive fallbacks.`
  })
}

const reportRawColors = (
  context: ValidationContext,
  text: string,
  offset: (colorOffset: number) => number,
  where: string
): void => {
  for (const color of rawColors(text)) {
    context.report(offset(color.offset), {
      message: `${color.value} in ${where} bypasses Lumen tokens.`,
      ruleId: 'raw-color',
      severity: 'warning',
      suggestion: 'Use a semantic token utility or var(--ui-*) value.'
    })
  }
}

const typeScaleSuggestion =
  'Use a Lumen type-scale role: font-size: var(--ui-text-body) with line-height: var(--ui-text-body-leading), or ' +
  '--ui-text-display, --ui-text-headline, --ui-text-title, --ui-text-title-sm, --ui-text-lead, --ui-text-body-md, ' +
  '--ui-text-body-sm, --ui-text-label, --ui-text-caption or --ui-text-micro, each with its -leading companion. ' +
  'The Typography variant prop takes the same role names.'

const spacingScaleSuggestion =
  'Use the spacing scale, var(--ui-space-xs) through var(--ui-space-5xl) (xs 4, sm 8, md 12, lg 16, xl 24, 2xl 32, ' +
  '3xl 48, 4xl 64 and 5xl 96px), or a role: --ui-space-related, --ui-space-group, --ui-space-section, ' +
  '--ui-space-inset or --ui-space-page.'

/** A literal font size or spacing value, described by what sets it, that skips the Lumen scale. */
const rawLengthIssue = (kind: LengthKind, what: string): IssueInput =>
  kind === 'font-size'
    ? {
        message: `${what} bypasses the Lumen type scale.`,
        ruleId: 'raw-font-size',
        severity: 'warning',
        suggestion: typeScaleSuggestion
      }
    : {
        message: `${what} bypasses the Lumen spacing scale.`,
        ruleId: 'raw-spacing',
        severity: 'warning',
        suggestion: spacingScaleSuggestion
      }

/** Literal font sizes and spacing in CSS text or a style object, wherever raw-color looks for colors. */
const reportRawLengths = (
  context: ValidationContext,
  text: string,
  objectSyntax: boolean,
  offset: (lengthOffset: number) => number,
  where: string
): void => {
  for (const length of rawLengths(text, objectSyntax)) {
    context.report(
      offset(length.offset),
      rawLengthIssue(length.kind, `${length.property}: ${quoted(length.value)} in ${where}`)
    )
  }
}

const checkClassAttribute = (context: ValidationContext, entry: TagAttribute): void => {
  for (const token of classTokens(entry.raw)) {
    if (isPaletteUtility(token)) {
      context.report(entry.start, {
        message: `${token} uses a fixed palette color instead of a Lumen token.`,
        ruleId: 'palette-class',
        severity: 'warning',
        suggestion: `Use semantic token utilities such as text-ink, bg-surface or border-line (${context.data.tokens.semantic.join(', ')}).`
      })
    }

    reportRawColors(context, token, () => entry.start, token)

    const length = arbitraryLength(token)

    if (length) context.report(entry.start, rawLengthIssue(length, quoted(token)))
  }
}

const checkStyling = (context: ValidationContext, tag: ScannedTag): void => {
  for (const entry of tag.attributes) {
    if (classAttributes.has(entry.name)) checkClassAttribute(context, entry)

    if (entry.name === 'style') {
      reportRawColors(context, entry.raw, () => entry.start, 'an inline style')

      reportRawLengths(context, entry.raw, entry.expression, () => entry.start, 'an inline style')
    }
  }
}

const isNativeTag = (tag: ScannedTag): boolean => tag.name === tag.name.toLowerCase() && !tag.name.includes('-')

// --- Label in name and project consistency --------------------------------------------------------

const hasNameFromContentRole = (tag: ScannedTag): boolean => {
  const role = tag.attributes.find(entry => entry.name === 'role')?.value

  return typeof role === 'string' && nameFromContentRoles.has(role.trim().toLowerCase())
}

const collapsedText = (text: string): string => text.trim().split(/\s+/u).join(' ')

/** An aria-label replaces the visible text as the accessible name, so it must start with that text. */
const checkLabelContent = (context: ValidationContext, tag: ScannedTag, label: string, component?: string): void => {
  const ariaLabel = tag.attributes.find(entry => entry.name === 'aria-label')

  if (!ariaLabel || ariaLabel.value === null || tag.spread || hasAttribute(tag, ['aria-labelledby'])) return

  const children = childrenOf(context.code, tag)
  const visible = children === null ? null : staticTextContent(children)

  if (visible === null) return

  const text = normalizedName(visible)
  const name = normalizedName(ariaLabel.value)

  // A lone glyph such as "X" or "i" is an icon, not a name speech-input users would say; axe skips it too.
  if (text === '' || /^.$/u.test(text) || name === text || name.startsWith(`${text} `)) return

  const shown = quoted(collapsedText(visible))
  const written = `aria-label="${quoted(ariaLabel.value)}"`
  // axe fails a name that doesn't contain the visible text; one that contains it later is a best-practice note.
  const contained = ` ${name} `.includes(` ${text} `)

  context.report(ariaLabel.start, {
    ...(component ? { component } : {}),
    message: contained
      ? `${label} ${written} doesn't start with its visible text "${shown}".`
      : `${label} ${written} doesn't contain its visible text "${shown}": speech-input users can't activate it by what they see, and axe reports label-content-name-mismatch.`,
    ruleId: 'label-content-mismatch',
    severity: contained ? 'info' : 'warning',
    suggestion: `Remove the aria-label so the visible text names it, or start the label with "${shown}".`
  })
}

const checkNameFromContent = (
  context: ValidationContext,
  tag: ScannedTag,
  resolved: ReturnType<typeof resolveTag>
): void => {
  if (resolved === 'unknown') return

  if (resolved === null) {
    if (isNativeTag(tag) && (nameFromContentElements.has(tag.name) || hasNameFromContentRole(tag)))
      checkLabelContent(context, tag, `<${tag.name}>`)

    return
  }

  const name = resolved === 'part' ? lumenComponentKey(context.imports, tag.name) : resolved.component.name

  if (name !== null && (nameFromContentComponents.has(name) || hasNameFromContentRole(tag)))
    checkLabelContent(context, tag, name, name)
}

const usedValueList = (name: string, values: readonly string[]): string =>
  values.map(value => `${name}="${value}"`).join(' or ')

/** Report variant-like literals that no file of the project uses for this component. */
const checkNewVariants = (context: ValidationContext, tag: ScannedTag, project: LumenProjectUsage): void => {
  const key = lumenComponentKey(context.imports, tag.name)
  const usage = key !== null && Object.hasOwn(project.components, key) ? project.components[key] : undefined

  if (key === null || !usage) return

  const partial = project.truncated ? ' The project scan stopped early, so a file it skipped may use it.' : ''

  for (const entry of tag.attributes) {
    const value = isVariantProp(entry.name) ? variantValue(entry) : null

    if (value === null || isDynamicValue(value)) continue

    const counts = usage.props?.[entry.name] ?? {}
    if (Object.hasOwn(counts, value)) continue

    const values = Object.keys(counts)

    // A value the project sets from an expression may be any value, so only literal-only props compare.
    if (values.some(isDynamicValue)) continue

    const written = `${key} ${entry.name}="${quoted(value)}"`
    const examples = values.slice(0, maxVariantExamples)
    const extra = values.length - examples.length
    const counted = examples.map(used => `"${used}" (${counts[used] ?? 0})`).join(', ')
    const more = extra > 0 ? `, plus ${extra} other ${extra === 1 ? 'value' : 'values'}` : ''
    const elements = `${usage.count} ${key} ${usage.count === 1 ? 'tag' : 'tags'}`
    const unset = values.reduce((remaining, used) => remaining - (counts[used] ?? 0), usage.count)
    const unsetNote = unset > 0 ? ` and leave it unset on ${unset}` : ''
    const orUnset = unset > 0 ? `, or leave ${entry.name} unset,` : ''

    context.report(entry.start, {
      component: key,
      message:
        values.length > 0
          ? `${written} isn't used anywhere in the project; its ${elements} ${usage.count === 1 ? 'uses' : 'use'} ${entry.name} ${counted}${more}${unsetNote}.${partial}`
          : `${written} is new: the project's ${elements} never set ${entry.name}.${partial}`,
      ruleId: 'new-variant',
      severity: 'info',
      suggestion:
        values.length > 0
          ? `Use ${usedValueList(entry.name, examples)}${orUnset} where the meaning matches an existing page; keep "${quoted(value)}" only for a new meaning.`
          : `Leave ${entry.name} unset to match the project, unless "${quoted(value)}" marks a new meaning.`
    })
  }
}

const correctionNameCache = new WeakMap<LumenData, Map<LumenFramework, string[]>>()

/** The names a snippet may render for its framework: components and parts, or lumen-* tags for Elements. */
const correctionNames = (context: ValidationContext): string[] => {
  const byFramework = correctionNameCache.get(context.data) ?? new Map<LumenFramework, string[]>()
  const cached = byFramework.get(context.framework)

  if (cached) return cached

  const { framework } = context
  const available = context.data.components.filter(component => component.frameworks[framework])
  const names =
    framework === 'elements'
      ? available.flatMap(component => component.frameworkDetails.elements.tagName ?? [])
      : [
          ...available.map(component => component.name),
          ...[...context.index.reactParts.keys()].filter(name => framework === 'react' || !reactOnlyParts.has(name))
        ]

  byFramework.set(framework, names)
  correctionNameCache.set(context.data, byFramework)

  return names
}

/** A "did you mean" correction for an invented or misspelled component, with where to import it. */
const unknownComponentSuggestion = (context: ValidationContext, name: string): string | null => {
  const [closest] = nearestNames(name, correctionNames(context), 1)

  if (!closest) return null

  if (context.framework === 'elements') return `Did you mean <${closest}>? Register it with defineLumenElements().`

  return `Did you mean ${closest}? Import it from ${frameworkPackages[context.framework]} and render <${closest}>.`
}

const checkTag = (context: ValidationContext, tag: ScannedTag): void => {
  noteMarkedElement(context, tag)

  const resolved = resolveTag(context, tag)

  if (
    resolved === 'part' &&
    lumenImportName(context.imports, tag.name) === 'IconButton' &&
    !tag.spread &&
    !mayName(tag.attributes.find(entry => entry.name === 'aria-label'))
  ) {
    context.report(tag.start, {
      message: 'IconButton requires a non-empty aria-label.',
      ruleId: 'missing-accessible-name',
      severity: 'error',
      suggestion: 'Name the action, for example aria-label="Save".'
    })
  }

  checkNameFromContent(context, tag, resolved)

  if (context.project) checkNewVariants(context, tag, context.project)

  if (resolved === 'unknown') {
    const imported = lumenImportName(context.imports, tag.name) ?? tag.name
    const translation = translationFor(imported)

    if (!context.reportedImports.has(imported)) {
      context.report(tag.start, {
        message: `<${tag.name}> is not in the bundled Lumen ${context.framework} catalog.`,
        ruleId: 'unknown-component',
        severity: 'warning',
        suggestion: translation
          ? translationText(translation)
          : (unknownComponentSuggestion(context, imported) ??
            'Search the catalog with lumen_search, or confirm the export in the installed package types.')
      })
    }
  } else if (resolved && resolved !== 'part') {
    openNativeChildScope(context, tag, resolved.component)

    checkComponentTag(context, tag, resolved)
  } else if (!resolved && isNativeTag(tag)) checkNativeElement(context, tag)

  checkStyling(context, tag)
}

// --- Design composition ---------------------------------------------------------------------------
// Warnings from the Interface Principles, Materials by purpose and Motion sections of
// docs/brand-guidelines.md. Each reports only what the markup states: a value set by an expression
// or a spread, or an element whose closing tag can't be paired, keeps the check silent.

/** Decorative and scroll-linked motion components; more than a few in one source compete with the content. */
const motionComponents = new Set([
  'AnimatedNumber',
  'ChartMotion',
  'DotBorder',
  'DotBurst',
  'DotConstellation',
  'DotDrawing',
  'DotScroll',
  'DotCounter',
  'DotDissolve',
  'DotMagnet',
  'DotPageTransition',
  'DotPoster',
  'DotReadingProgress',
  'DotReveal',
  'DotScramble',
  'DotTicker',
  'DotTypography',
  'DotSpectrum',
  'DotTrail',
  'DotTransition',
  'DotCursor',
  'DotMorph',
  'DotText',
  'DotField',
  'DotFlow',
  'DotGlobe',
  'DotImage',
  'DotShape',
  'Marquee',
  'MotionGroup',
  'Parallax',
  'Particles',
  'RevealGroup',
  'ScrollReveal',
  'SplitText',
  'Thread',
  'TextRoll',
  'ViewProgress',
  'VisualEffect'
])
const maxMotionComponents = 3

/** Controls that each count as one form field. */
const formFieldComponents = new Set([
  'AmountField',
  'Autocomplete',
  'Cascader',
  'Checkbox',
  'CheckboxGroup',
  'ColorPicker',
  'Combobox',
  'DatePicker',
  'DateRangePicker',
  'FileUpload',
  'Input',
  'InputOTP',
  'Mentions',
  'NativeSelect',
  'NumberField',
  'PasswordField',
  'PhoneInput',
  'RadioGroup',
  'RichTextEditor',
  'SearchField',
  'SeatMap',
  'Select',
  'Slider',
  'Switch',
  'Textarea',
  'TimeField',
  'TreeSelect'
])
const nonFieldInputTypes = new Set(['button', 'hidden', 'image', 'reset', 'submit'])
const denseFormFields = 3
/** Forms that glass always puts on a translucent surface. */
const glassFormComponents = new Set(['DialogForm', 'Form'])
/** Surfaces that may take glass, unless they hold a dense form. */
const glassSurfaceComponents = new Set(['Card', 'Dialog', 'Drawer', 'Sheet'])
/** Containers that group fields, so a glass Field is judged by the form around it. */
const formScopeComponents = new Set([...glassFormComponents, ...glassSurfaceComponents])
const glassOnValues = new Set(['', 'strong', 'subtle', 'true'])

const containedCardVariants = new Set(['default', 'interactive'])
/** Overlays render apart from the page, so a Card inside one doesn't nest in the Card that opens it. */
const overlaySurfaces = new Set(['AlertDialog', 'Dialog', 'Drawer', 'HoverCard', 'Popover', 'Sheet'])

/** The variant, set or left as the default, that renders each action as the filled primary one. */
const primaryActionVariants = new Map([
  ['Button', 'default'],
  ['ButtonLink', 'primary'],
  ['DialogClose', 'default']
])
/** Text between two actions that means an expression may render only one of them. */
const expressionCharacters = new Set([':', '?', '{', '}'])
/** Sibling actions sit close together; a longer gap between two is read as separate groups. */
const maxActionGap = 400

const headingPattern = /^h[1-6]$/u
const headingProps = ['as', 'headingLevel', 'level']
/** Code that starts another React component or render branch, so its headings render somewhere else. */
const renderBoundaryMarkers = ['=>', 'function', 'return']

interface OpenElement {
  /** Where its closing tag starts, where its opening tag ends when it holds nothing, or Infinity when unpaired. */
  end: number
  tag: ScannedTag
}

interface CardScope extends OpenElement {
  /** An overlay inside a card, which starts a separate surface. */
  overlay: boolean
}

interface FormScope extends OpenElement {
  /** The scope's own glass, when it is a surface that may take glass. */
  glass: TagAttribute | null
  /** The glass of the first Field directly in this scope. */
  glassField: TagAttribute | null
  name: string
}

/** The prop that sets a component's heading level, and the level it renders without that prop. */
interface HeadingSpec {
  defaultLevel: number | null
  prop: string
}

/** A heading's level; unknown when an expression sets it, null when the tag renders no heading. */
type HeadingLevel = number | 'unknown' | null

interface CompositionState {
  /** Contained cards and the overlays inside them whose closing tag is known, innermost last. */
  cards: CardScope[]
  /** Form field starts in document order. */
  fields: readonly number[]
  /** The previous statically known heading level; null before the first and after an unknown one. */
  heading: number | null
  headingSpecs: Map<string, HeadingSpec | null>
  motion: number
  /** Elements around the current tag, innermost last. */
  open: OpenElement[]
  /** Per action group, the end of its last primary action and how many ran together. */
  primaryRuns: Map<string, { count: number; end: number }>
  /** Forms and surfaces whose closing tag is known, innermost last. */
  scopes: FormScope[]
  /** Where the last top-level element's content ends. */
  treeEnd: number
}

/** The Lumen component a tag renders, as named in the catalog or as its imported part name. */
const lumenTagName = (context: ValidationContext, tag: ScannedTag): string | null => {
  const elements = context.framework === 'elements'
  const key = elements ? tag.name.toLowerCase() : lumenComponentKey(context.imports, tag.name)

  if (key === null) return null

  if (key.startsWith('lumen-')) return context.index.byTagName.get(key)?.name ?? null

  return elements ? null : key
}

/** A tag name as the page reads it: HTML ignores case. */
const nativeName = (context: ValidationContext, tag: ScannedTag): string =>
  context.framework === 'elements' ? tag.name.toLowerCase() : tag.name

/** Where an element's content ends: its closing tag, its opening tag when it holds nothing, or Infinity. */
const contentEnd = (context: ValidationContext, tag: ScannedTag): number =>
  context.emptyElements.has(tag.start)
    ? tag.openEnd
    : (context.elementCloses.get(tag.start) ?? Number.POSITIVE_INFINITY)

/** A prop's literal value: undefined when absent, null when an expression, a bare attribute or a spread hides it. */
const literalProp = (tag: ScannedTag, name: string): string | null | undefined =>
  tag.spread ? null : tag.attributes.find(attribute => attribute.name === name)?.value

const isNativeField = (context: ValidationContext, tag: ScannedTag): boolean => {
  const name = nativeName(context, tag)

  if (name === 'select' || name === 'textarea') return true

  const type = tag.attributes.find(entry => entry.name === 'type')?.value ?? 'text'

  return name === 'input' && !nonFieldInputTypes.has(type.trim().toLowerCase())
}

/**
 * Where each form field starts. A native control inside a Lumen field, such as the date input a
 * DatePicker enhances, is part of that field rather than another one.
 */
const formFieldPositions = (
  context: ValidationContext,
  tags: readonly ScannedTag[],
  names: readonly (string | null)[]
): number[] => {
  const positions: number[] = []
  let fieldEnd = -1

  for (const [index, tag] of tags.entries()) {
    const name = names[index] ?? null

    if (name !== null && formFieldComponents.has(name)) {
      positions.push(tag.start)

      fieldEnd = Math.max(fieldEnd, contentEnd(context, tag))
    } else if (tag.start >= fieldEnd && isNativeField(context, tag)) positions.push(tag.start)
  }

  return positions
}

const fieldsWithin = (fields: readonly number[], start: number, end: number): number =>
  lowerBound(fields, end) - lowerBound(fields, start)

const glassSuggestion =
  'Keep dense forms on an opaque surface: remove glass, or use Card variant="muted" for a quiet group. Glass is ' +
  'for selected floating navigation and transient controls.'

/** Report a closed form or surface that holds a dense form on glass, by its own glass or a glass Field. */
const closeFormScope = (context: ValidationContext, state: CompositionState, scope: FormScope): void => {
  const count = fieldsWithin(state.fields, scope.tag.openEnd, scope.end)

  if (count < denseFormFields) return

  if (scope.glass) {
    context.report(scope.glass.start, {
      component: scope.name,
      message: `${scope.name} glass holds ${count} form fields on a translucent surface.`,
      ruleId: 'glass-dense-form',
      severity: 'warning',
      suggestion: glassSuggestion
    })
  } else if (scope.glassField) {
    context.report(scope.glassField.start, {
      component: 'Field',
      message: `Field glass sits in a form of ${count} fields, so the form reads over a translucent surface.`,
      ruleId: 'glass-dense-form',
      severity: 'warning',
      suggestion: glassSuggestion
    })
  }
}

/** Pop the elements, cards and form scopes that end before a position; scopes report as they close. */
const closeEndedElements = (context: ValidationContext, state: CompositionState, position: number): void => {
  for (let top = state.open.at(-1); top && top.end <= position; top = state.open.at(-1)) state.open.pop()

  for (let top = state.cards.at(-1); top && top.end <= position; top = state.cards.at(-1)) state.cards.pop()

  for (let top = state.scopes.at(-1); top && top.end <= position; top = state.scopes.at(-1)) {
    state.scopes.pop()

    closeFormScope(context, state, top)
  }
}

/** A default or interactive Card, or a native element with the ui-card class: a bordered, contained surface. */
const isContainedCard = (tag: ScannedTag, name: string | null): boolean => {
  if (name === 'Card') {
    const variant = literalProp(tag, 'variant')

    return variant === undefined || (variant !== null && containedCardVariants.has(variant))
  }

  if (name !== null || !isNativeTag(tag)) return false

  const tokens = tag.attributes
    .filter(entry => classAttributes.has(entry.name) && entry.raw.includes('ui-card'))
    .flatMap(entry => classTokens(entry.raw))

  return tokens.includes('ui-card') && !tokens.includes('ui-card--muted') && !tokens.includes('ui-card--unstyled')
}

const checkNestedCard = (
  context: ValidationContext,
  state: CompositionState,
  tag: ScannedTag,
  name: string | null
): void => {
  const end = contentEnd(context, tag)
  const outer = state.cards.at(-1)

  if (name !== null && overlaySurfaces.has(name)) {
    if (outer && Number.isFinite(end) && end > tag.openEnd) state.cards.push({ end, overlay: true, tag })

    return
  }

  if (!isContainedCard(tag, name)) return

  if (outer && !outer.overlay && tag.start >= outer.tag.openEnd) {
    let label = `<${tag.name}> with the ui-card class`

    if (name === 'Card') label = context.framework === 'elements' ? `<${tag.name}>` : 'Card'

    context.report(tag.start, {
      component: 'Card',
      message: `${label} sits inside another Card, so a bordered surface repeats inside a contained one.`,
      ruleId: 'nested-card',
      severity: 'warning',
      suggestion:
        'Use Card variant="muted" for a supporting group, an open layout with spacing for a section, or grouped ' +
        'rows such as Item or a list inside the one Card. Keep the default Card for independent objects.'
    })
  }

  if (Number.isFinite(end) && end > tag.openEnd) state.cards.push({ end, overlay: false, tag })
}

const isPrimaryAction = (context: ValidationContext, tag: ScannedTag, name: string): boolean => {
  const primary = primaryActionVariants.get(name)

  // DialogClose renders a Button in React and Astro; lumen-dialog-close carries no button variant classes.
  if (primary === undefined || (name === 'DialogClose' && context.framework === 'elements')) return false

  const variant = literalProp(tag, 'variant')

  // A tone marks a destructive or success action, which may stay filled beside the primary one; only
  // an explicit primary variant counts it.
  return variant === undefined ? !hasAttribute(tag, ['tone']) : variant === primary
}

/** The index of the attribute that holds a position inside an opening tag. */
const attributeIndexAt = (tag: ScannedTag, position: number): number => {
  let low = 0
  let high = tag.attributes.length

  while (low < high) {
    const middle = (low + high) >>> 1

    if ((tag.attributes[middle]?.start ?? position) <= position) low = middle + 1
    else high = middle
  }

  return low - 1
}

/**
 * The actions a tag competes with: its siblings in one parent element, such as a ButtonGroup,
 * DialogFooter, CardFooter, Toolbar or form, or in one attribute that passes markup. Null at the top
 * level, and inside an element whose closing tag can't be paired.
 */
const actionGroup = (state: CompositionState, tag: ScannedTag): string | null => {
  const parent = state.open.at(-1)

  if (!parent) return null

  if (tag.start < parent.tag.openEnd) return `${parent.tag.start}:${attributeIndexAt(parent.tag, tag.start)}`

  return Number.isFinite(parent.end) ? String(parent.tag.start) : null
}

/** Whether only markup and text separate two nearby actions, so both render; a bounded scan. */
const plainGap = (code: string, from: number, to: number): boolean => {
  if (to - from > maxActionGap) return false

  for (let index = from; index < to; index++) if (expressionCharacters.has(code.charAt(index))) return false

  return true
}

const checkPrimaryAction = (
  context: ValidationContext,
  state: CompositionState,
  tag: ScannedTag,
  name: string | null
): void => {
  if (name === null || !isPrimaryAction(context, tag, name)) return

  const group = actionGroup(state, tag)

  if (group === null) return

  const previous = state.primaryRuns.get(group)
  const count =
    previous !== undefined && previous.end <= tag.start && plainGap(context.code, previous.end, tag.start)
      ? previous.count + 1
      : 1

  state.primaryRuns.set(group, { count, end: contentEnd(context, tag) })

  if (count !== 2) return

  context.report(tag.start, {
    component: name,
    message: `${name} is a second primary action in the same group, so neither reads as the dominant one.`,
    ruleId: 'multiple-primary-actions',
    severity: 'warning',
    suggestion:
      'Keep one filled primary action per task group and set variant="secondary", "outline" or "ghost" on the ' +
      'supporting ones. Tone keeps a destructive action red at any prominence; let its label explain the consequence.'
  })
}

/** The glass attribute when it turns the material on: bare, true, "subtle" or "strong". */
const activeGlass = (tag: ScannedTag): TagAttribute | null => {
  const entry = tag.attributes.find(attribute => attribute.name === 'glass')

  if (!entry) return null

  const value = entry.value ?? (entry.expression ? entry.raw : null)

  return value === null || glassOnValues.has(value.trim().toLowerCase()) ? entry : null
}

const isFormScope = (context: ValidationContext, tag: ScannedTag, name: string | null): boolean =>
  name === null ? nativeName(context, tag) === 'form' : formScopeComponents.has(name)

const checkGlass = (
  context: ValidationContext,
  state: CompositionState,
  tag: ScannedTag,
  name: string | null
): void => {
  const glass = name === null ? null : activeGlass(tag)

  if (glass && name !== null && glassFormComponents.has(name)) {
    context.report(glass.start, {
      component: name,
      message: `${name} glass puts a form on a translucent surface.`,
      ruleId: 'glass-dense-form',
      severity: 'warning',
      suggestion: glassSuggestion
    })
  }

  const scope = state.scopes.at(-1)

  if (glass && name === 'Field' && scope && tag.start >= scope.tag.openEnd) scope.glassField ??= glass

  const end = contentEnd(context, tag)

  if (!isFormScope(context, tag, name) || !Number.isFinite(end) || end <= tag.openEnd) return

  state.scopes.push({
    end,
    glass: glass && name !== null && glassSurfaceComponents.has(name) ? glass : null,
    glassField: null,
    name: name ?? 'form',
    tag
  })
}

/** A heading level such as `2`, `"h2"` or `3` from `{3}`; null when the text names none. */
const parseHeadingLevel = (text: string): number | null => {
  const trimmed = text.trim()
  const quote = trimmed.charAt(0)
  const unquoted = (quote === '"' || quote === "'") && trimmed.endsWith(quote) ? trimmed.slice(1, -1) : trimmed
  const digit = unquoted.startsWith('h') ? unquoted.slice(1) : unquoted

  return digit.length === 1 && digit >= '1' && digit <= '6' ? Number(digit) : null
}

/**
 * How a component or part sets its heading level, from its catalog rows: `headingLevel`, `level`, or
 * an `as` prop that accepts heading elements. Parts such as FeatureGridItem are listed under their
 * component as `FeatureGridItem headingLevel`.
 */
const headingSpecFor = (context: ValidationContext, name: string): HeadingSpec | null => {
  const component = context.index.byName.get(name)
  const owner = component ?? context.index.reactParts.get(name)

  for (const row of owner?.apiReference ?? []) {
    if (row.frameworks && !row.frameworks.includes(context.framework)) continue

    const names = component ? apiAttributeNames(row.attribute) : [row.attribute.trim()]
    const prop = headingProps.find(candidate => names.includes(component ? candidate : `${name} ${candidate}`))

    if (prop !== undefined && row.values.split('|').some(member => parseHeadingLevel(member) !== null))
      return { defaultLevel: parseHeadingLevel(row.defaultValue), prop }
  }

  return null
}

const cachedHeadingSpec = (context: ValidationContext, state: CompositionState, name: string): HeadingSpec | null => {
  const cached = state.headingSpecs.get(name)

  if (cached !== undefined) return cached

  const spec = headingSpecFor(context, name)

  state.headingSpecs.set(name, spec)

  return spec
}

const headingLevelOf = (
  context: ValidationContext,
  state: CompositionState,
  tag: ScannedTag,
  name: string | null
): HeadingLevel => {
  if (name === null) {
    const native = nativeName(context, tag)

    return headingPattern.test(native) ? Number(native.slice(1)) : null
  }

  const spec = cachedHeadingSpec(context, state, name)

  if (spec === null) return null

  if (context.framework === 'elements') {
    // A lumen-* header renders a heading only from its heading attribute; otherwise a native child is the title.
    if (spec.prop !== 'headingLevel' || !hasAttribute(tag, ['heading'])) return null

    const level = tag.attributes.find(entry => entry.name === 'heading-level')

    return level ? (parseHeadingLevel(level.value ?? '') ?? 'unknown') : (spec.defaultLevel ?? 'unknown')
  }

  const entry = tag.attributes.find(attribute => attribute.name === spec.prop)

  if (!entry) return tag.spread ? 'unknown' : spec.defaultLevel

  const level = parseHeadingLevel(entry.value ?? entry.raw)

  if (level !== null) return level

  // A literal `as` such as "div" renders no heading; an expression may render any level.
  return spec.prop === 'as' && entry.value !== null ? null : 'unknown'
}

const checkHeading = (
  context: ValidationContext,
  state: CompositionState,
  tag: ScannedTag,
  name: string | null
): void => {
  if (context.templates.has(tag.start)) return

  const level = headingLevelOf(context, state, tag, name)

  if (level === null) return

  const previous = state.heading

  state.heading = level === 'unknown' ? null : level

  if (level === 'unknown' || previous === null || level <= previous + 1) return

  const label = name === null ? `<${tag.name}>` : `${name} (h${level})`
  const missing = level - previous === 2 ? `h${previous + 1}` : `h${previous + 1} to h${level - 1}`

  context.report(tag.start, {
    ...(name === null ? {} : { component: name }),
    message: `${label} follows an h${previous}, skipping ${missing}.`,
    ruleId: 'heading-level-skip',
    severity: 'warning',
    suggestion:
      `Step down one level at a time: use h${previous + 1} here or add the missing section heading. ` +
      'Set the visual size with Typography variant or the --ui-text-* scale, not the heading level.'
  })
}

/**
 * Start a top-level element. In React, one after an arrow, a function or a return belongs to another
 * component or render branch, so its headings don't follow the ones before it. The gaps between
 * top-level elements never overlap, so the scan stays linear.
 */
const startRenderTree = (context: ValidationContext, state: CompositionState, tag: ScannedTag): void => {
  const gap = context.framework === 'react' ? context.code.slice(state.treeEnd, tag.start) : ''

  if (renderBoundaryMarkers.some(marker => gap.includes(marker))) state.heading = null

  state.treeEnd = contentEnd(context, tag)
}

const checkMotion = (
  context: ValidationContext,
  state: CompositionState,
  tag: ScannedTag,
  name: string | null
): void => {
  if (name === null || !motionComponents.has(name)) return

  state.motion++

  if (state.motion !== maxMotionComponents + 1) return

  context.report(tag.start, {
    component: name,
    message: `${name} is motion component ${state.motion} in this source; keep motion to a few editorial moments.`,
    ruleId: 'excess-motion',
    severity: 'warning',
    suggestion:
      'Keep motion to one to three focal moments: a ScrollReveal or RevealGroup for a featured section, Parallax or ' +
      'ViewProgress only at a cover or section edge, and no marquees or decorative motion on repeated items.'
  })
}

/**
 * Design-composition warnings in one pass over the tags in document order. Each tag pushes and pops
 * the element, card and form-scope stacks at most once, and fields are counted by binary search, so
 * the pass stays linear.
 */
const checkComposition = (context: ValidationContext, tags: readonly ScannedTag[]): void => {
  const names = tags.map(tag => lumenTagName(context, tag))
  const state: CompositionState = {
    cards: [],
    fields: formFieldPositions(context, tags, names),
    heading: null,
    headingSpecs: new Map(),
    motion: 0,
    open: [],
    primaryRuns: new Map(),
    scopes: [],
    treeEnd: 0
  }

  for (const [index, tag] of tags.entries()) {
    const name = names[index] ?? null

    closeEndedElements(context, state, tag.start)

    if (state.open.length === 0) startRenderTree(context, state, tag)

    checkNestedCard(context, state, tag, name)

    checkPrimaryAction(context, state, tag, name)

    checkGlass(context, state, tag, name)

    checkHeading(context, state, tag, name)

    checkMotion(context, state, tag, name)

    state.open.push({ end: contentEnd(context, tag), tag })
  }

  closeEndedElements(context, state, Number.POSITIVE_INFINITY)
}

/** A part such as TabsContent of Tabs: the owner's name followed by an uppercase letter. */
const isOwnedPartName = (part: string, owner: string): boolean => {
  const next = part.charAt(owner.length)

  return part.length > owner.length && part.startsWith(owner) && next >= 'A' && next <= 'Z'
}

/** Parts that hold a compound's state themselves, so other parts may sit inside them instead of the owner. */
const isRootPart = (name: string): boolean => name.endsWith('Provider') || name.endsWith('Root')

/**
 * Whether only plain markup separates a part from its component's element, so both render in one
 * tree. A gap past `maxChildrenWindow` or one that starts another component or render branch is a
 * separate tree; the window keeps the scan bounded however many parts a snippet has.
 */
const sameRenderTree = (code: string, from: number, to: number): boolean => {
  if (!Number.isFinite(from) || to - from > maxChildrenWindow) return false

  const between = code.slice(Math.max(0, from), Math.max(0, to))

  return !renderBoundaryMarkers.some(marker => between.includes(marker)) && !between.includes('export ')
}

interface OwnerSpan {
  end: number
  start: number
}

const addSpan = (owners: Map<string, OwnerSpan[]>, name: string, span: OwnerSpan): void => {
  const spans = owners.get(name)

  if (spans) spans.push(span)
  else owners.set(name, [span])
}

const partOwnerCache = new WeakMap<LumenData, Map<string, string[]>>()

/**
 * Every component that lists each React part. A part may serve several components, such as
 * PopoverTrigger inside both Popover and HoverCard, and any of them may hold it.
 */
const partOwners = (data: LumenData): Map<string, string[]> => {
  const cached = partOwnerCache.get(data)

  if (cached) return cached

  const owners = new Map<string, string[]>()

  for (const component of data.components) {
    for (const part of component.frameworkDetails.react.parts ?? []) {
      const list = owners.get(part.name)

      if (list) list.push(component.name)
      else owners.set(part.name, [component.name])
    }
  }

  partOwnerCache.set(data, owners)

  return owners
}

/**
 * Compound parts rendered outside every element of their component, such as a TabsContent after the
 * closing </Tabs>. A part reports only when its component renders in the same render tree, because a
 * file may hold only the parts that another file wraps. React and Astro only: Elements parts are
 * documented children of their own tags.
 */
const checkOrphanParts = (context: ValidationContext, tags: readonly ScannedTag[]): void => {
  if (context.framework === 'elements') return

  const owners = new Map<string, OwnerSpan[]>()
  const ownersOf = partOwners(context.data)
  const parts: { holders: readonly string[]; owner: string; part: string; tag: ScannedTag }[] = []

  for (const tag of tags) {
    const name = lumenTagName(context, tag)

    if (name === null) continue

    const holders = ownersOf.get(name) ?? []
    const owner = holders.find(candidate => isOwnedPartName(name, candidate))
    const span = { end: contentEnd(context, tag), start: tag.start }

    if (context.index.byName.has(name)) addSpan(owners, name, span)

    if (owner && isRootPart(name)) {
      addSpan(owners, owner, span)

      continue
    }

    // A part the catalog also lists on its own, such as SidebarTrigger or ToastViewport, may render anywhere.
    if (!owner || context.index.byName.has(name)) continue

    parts.push({ holders, owner, part: name, tag })
  }

  // The report keeps at most maxIssues findings, so checking more parts than that only costs time.
  for (const { holders, owner, part, tag } of parts.slice(0, maxIssues)) {
    const spans = holders.flatMap(holder => owners.get(holder) ?? [])

    if (spans.length === 0 || spans.some(span => span.start < tag.start && tag.start < span.end)) continue

    // Only the nearest owner element before and after the part can share its render tree.
    let before: OwnerSpan | undefined
    let after: OwnerSpan | undefined

    for (const span of spans) {
      if (span.end <= tag.start && (!before || span.end > before.end)) before = span
      if (span.start > tag.start && (!after || span.start < after.start)) after = span
    }

    const sameTree =
      (before !== undefined && sameRenderTree(context.code, before.end, tag.start)) ||
      (after !== undefined && sameRenderTree(context.code, tag.openEnd, after.start))

    if (!sameTree) continue

    context.report(tag.start, {
      component: owner,
      message: `<${tag.name}> sits outside every <${owner}> in this snippet.`,
      ruleId: 'orphan-part',
      severity: 'warning',
      suggestion: `Move it inside <${owner}>…</${owner}>: ${part} is a part of ${owner} and works only inside it.`
    })
  }
}

const checkSetup = (context: ValidationContext): void => {
  if (context.usesRuntimeComponent && !context.code.includes('UIPrimitives')) {
    context.report(0, {
      message: 'This snippet uses interactive Astro primitives but does not mount UIPrimitives.',
      ruleId: 'astro-runtime',
      severity: 'info',
      suggestion: 'Mount <UIPrimitives /> from @santi020k/lumen-astro/runtime once, usually in the layout.'
    })
  }

  if (context.usesElements && !context.code.includes('defineLumenElements')) {
    context.report(0, {
      message: 'This snippet renders lumen-* elements but does not register them.',
      ruleId: 'elements-registration',
      severity: 'info',
      suggestion: 'Call defineLumenElements() from @santi020k/lumen-elements/define once at startup.'
    })
  }
}

const formatReport = (report: ValidationReport): string => {
  const { errors, infos, warnings } = report.summary
  const shown = report.truncated ? ` (first ${maxIssues} shown)` : ''

  const { project } = report
  const partial = project?.truncated ? ' (partial scan)' : ''
  const excluded =
    project && project.excludedFiles.length > 0
      ? `, leaving out ${project.excludedFiles.join(', ')}, which ${project.excludedFiles.length === 1 ? 'holds' : 'hold'} this code`
      : ''
  const componentCount = project?.components === 1 ? '1 component' : `${project?.components ?? 0} components`
  const compared = project ? [`Compared with ${componentCount} used in ${project.root}${partial}${excluded}.`] : []

  return [
    `Lumen ${report.framework} validation: ${errors} errors, ${warnings} warnings, ${infos} info${shown}.`,
    ...compared,
    ...report.issues.map(
      issue => `${issue.line}:${issue.column} ${issue.severity} ${issue.ruleId}: ${issue.message} ${issue.suggestion}`
    ),
    'Static checks use the bundled catalog; they do not prove rendered accessibility or installed-version compatibility.'
  ].join('\n')
}

/**
 * Statically check an Astro, React or Web Components snippet against the bundled Lumen contracts.
 * With `project`, also report variant-like values the existing app doesn't use (new-variant).
 */
export const validateCode = (
  args: { code: string; framework: LumenFramework; project?: LumenProjectUsage | undefined },
  data: LumenData = loadLumenData()
): LumenToolResult<ValidationReport> => {
  const { code, framework, project } = args
  const starts = lineStarts(code)
  const issues: ValidationIssue[] = []
  // Counts cover every finding, so an error past the issue limit still makes the report invalid.
  const totals: Record<ValidationSeverity, number> = { error: 0, info: 0, warning: 0 }
  let truncated = false

  const context: ValidationContext = {
    checked: new Set(),
    reportedImports: new Set(),
    code,
    data,
    datePickerParts: {
      closeStarts: [],
      closeOpens: new Map(),
      controls: new Map(),
      popovers: new Map(),
      values: new Map(),
      valueStarts: new Map(),
      tags: [],
      tagStarts: []
    },
    framework,
    iconSuggestions: new Map(),
    imports: scanImports(code),
    index: catalogIndex(data),
    labelTargets: new Set(),
    elementCloses: new Map(),
    emptyElements: new Set(),
    templates: new Map(),
    nativeChildScopes: [],
    nativeChildStacks: new Map(),
    project,
    report: (offset, issue) => {
      totals[issue.severity]++
      truncated ||= issues.length >= maxIssues

      if (!truncated) issues.push({ ...positionOf(starts, offset), ...issue })
    },
    usesElements: false,
    usesRuntimeComponent: false
  }

  const markup = scanMarkup(code)

  const pairs = pairClosingTags(markup, framework)

  context.elementCloses = pairs.closes

  context.emptyElements = pairs.empty

  context.templates = templateOwners(markup, pairs, framework)

  context.labelTargets = labelTargets(context, markup.tags)

  const values = new Map(
    markup.tags.filter(tag => hasAttribute(tag, ['data-ui-date-picker-value'])).map(tag => [tag.start, tag] as const)
  )

  const closeOpens = new Map([...context.elementCloses].map(([open, close]) => [close, open] as const))

  context.datePickerParts = {
    closeStarts: [...closeOpens.keys()].sort((first, second) => first - second),
    closeOpens,
    controls: partPositions(markup.tags, 'data-ui-date-picker-control', context.templates),
    popovers: partPositions(markup.tags, 'data-ui-date-picker-popover', context.templates),
    values,
    valueStarts: partPositions(markup.tags, 'data-ui-date-picker-value', context.templates),
    tags: markup.tags,
    tagStarts: markup.tags.map(tag => tag.start)
  }

  checkImports(context)

  checkRemovedImports(context)

  checkTranslatedImports(context)

  for (const tag of markup.tags) checkTag(context, tag)

  checkWrapperNamedChildren(context)

  checkComposition(context, markup.tags)

  checkOrphanParts(context, markup.tags)

  for (const block of markup.styleBlocks) {
    reportRawColors(context, block.text, offset => block.start + offset, 'a style block')

    reportRawLengths(context, block.text, false, offset => block.start + offset, 'a style block')
  }

  checkSetup(context)

  issues.sort((left, right) => left.line - right.line || left.column - right.column)

  const report: ValidationReport = {
    catalogVersion: data.meta.serverVersion,
    componentsChecked: [...context.checked].sort((left, right) => left.localeCompare(right)),
    framework,
    issues,
    ...(project
      ? {
          project: {
            components: Object.keys(project.components).length,
            excludedFiles: project.excludedFiles,
            root: project.root,
            truncated: project.truncated
          }
        }
      : {}),
    summary: { errors: totals.error, infos: totals.info, warnings: totals.warning },
    truncated,
    valid: totals.error === 0
  }

  return { data: report, text: formatReport(report) }
}
