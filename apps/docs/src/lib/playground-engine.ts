/**
 * Universal playground engine.
 *
 * Scans real documentation snippets (Astro, React, React Native, Elements, Dioxus, SwiftUI, Compose
 * and ArkUI) with linear, string-aware scanners, derives typed controls from editable literals, and
 * renders edited copies by replacing only those literal spans. Equivalent props share one key
 * (`Owner.prop`), so one control updates every framework at once. No code is evaluated.
 */

export type PlaygroundControlKind = 'choice' | 'number' | 'text' | 'toggle'

export interface PlaygroundExample {
  code: string
  label: string
}

export interface PlaygroundControl {
  key: string
  kind: PlaygroundControlKind
  label: string
  options?: string[]
  value: string
}

export interface Playground {
  controls: PlaygroundControl[]
  render: (values: Record<string, string>) => PlaygroundExample[]
}

type Syntax = 'kotlin' | 'markup' | 'rust' | 'swift' | 'ts'
type EnumStyle = 'camel' | 'kebab' | 'pascal'

interface Occurrence {
  end: number
  key: string
  kind: PlaygroundControlKind
  owner: string
  prop: string
  start: number
  value: string
  write: (value: string) => string
}

/** Explicit limits keep scanning and rendering bounded for any input. */
export const playgroundLimits = {
  maxCodeLength: 60_000,
  maxControls: 24,
  maxNumber: 100_000,
  maxOccurrencesPerExample: 240,
  maxOptions: 12,
  maxTextLength: 80
} as const

const textProps = new Set([
  'alt',
  'ariaLabel',
  'caption',
  'description',
  'emptyMessage',
  'eyebrow',
  'heading',
  'helper',
  'helperText',
  'hint',
  'label',
  'message',
  'placeholder',
  'subtitle',
  'summary',
  'text',
  'title'
])

const choiceProps = new Set([
  'align',
  'density',
  'intent',
  'layout',
  'orientation',
  'placement',
  'position',
  'shape',
  'side',
  'size',
  'status',
  'tone',
  'variant'
])

const colorProps = new Set(['accent', 'background', 'color', 'fill', 'stroke', 'tint'])

const bareToggleProps = new Set([
  'checked',
  'disabled',
  'dismissible',
  'invalid',
  'loading',
  'multiple',
  'open',
  'readonly',
  'required',
  'striped'
])

const blockedNumberProps = new Set(['id', 'index', 'key', 'tabIndex', 'zIndex'])

const voidTags = new Set(['area', 'br', 'col', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr'])

const textAliases = new Set(['children', 'content', 'text'])

// ---------------------------------------------------------------------------------------------
// Naming helpers

const isLetter = (character: string | undefined): boolean => character !== undefined && /\p{L}/u.test(character)

const isIdentifierCharacter = (character: string | undefined): boolean =>
  character !== undefined && /[\w$]/u.test(character)

const isDigit = (character: string | undefined): boolean =>
  character !== undefined && character >= '0' && character <= '9'

const isSpace = (character: string | undefined): boolean => character !== undefined && /\s/u.test(character)

const isUpper = (character: string | undefined): boolean =>
  character !== undefined && character >= 'A' && character <= 'Z'

const splitWords = (value: string): string[] => {
  const words: string[] = []
  let current = ''

  for (const character of value) {
    if (character === '-' || character === '_' || character === ' ' || character === '.') {
      if (current) words.push(current)

      current = ''
    } else if (isUpper(character) && current && !isUpper(current[current.length - 1])) {
      words.push(current)
      current = character
    } else current += character
  }

  if (current) words.push(current)

  return words.map(word => word.toLowerCase())
}

const toKebab = (value: string): string => splitWords(value).join('-')

const toCamel = (value: string): string =>
  splitWords(value)
    .map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join('')

const toPascal = (value: string): string =>
  splitWords(value)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')

const normalizeOwner = (name: string): string => {
  let base = name

  if (base.startsWith('lumen-')) base = base.slice(6)
  else if (base.startsWith('ui-')) base = base.slice(3)
  else if (base.startsWith('Lumen') && isUpper(base[5])) base = base.slice(5)

  return toPascal(base)
}

const normalizeProp = (name: string): { invert: boolean; prop: string } => {
  let prop = toCamel(name)

  if (prop === 'enabled' || prop === 'isEnabled') return { invert: true, prop: 'disabled' }

  if (prop.length > 2 && prop.startsWith('is') && isUpper(name.replace(/^is/u, '')[0])) {
    prop = prop.charAt(2).toLowerCase() + prop.slice(3)
  }

  if (textAliases.has(prop)) prop = 'text'

  return { invert: false, prop }
}

const enumStyle = (raw: string): EnumStyle => {
  if (isUpper(raw[0])) return 'pascal'

  return /[A-Z]/u.test(raw) ? 'camel' : 'kebab'
}

const formatEnum = (value: string, style: EnumStyle): string => {
  if (style === 'pascal') return toPascal(value)

  if (style === 'camel') return toCamel(value)

  return toKebab(value)
}

// ---------------------------------------------------------------------------------------------
// Value validation and escaping

/**
 * Normalizes user text: drops control and format characters, collapses whitespace to single
 * spaces, and caps the length. Punctuation is kept; each literal writer escapes it for its syntax.
 */
export const sanitizePlaygroundText = (value: string): string => {
  let output = ''
  let length = 0
  let lastSpace = false

  for (const character of value) {
    if (length >= playgroundLimits.maxTextLength) break

    if (/\s/u.test(character)) {
      if (!lastSpace && output) {
        output += ' '
        length += 1
      }

      lastSpace = true
    } else if (!/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}]/u.test(character)) {
      output += character
      length += 1
      lastSpace = false
    }
  }

  return output.trim()
}

/** Syntax contexts a text value can be written into. */
type TextContext = 'html-attribute' | 'html-text' | 'js-string' | 'kotlin-string' | 'rust-format' | 'swift-string'

const escapeMap = (value: string, map: Readonly<Record<string, string>>): string => {
  let output = ''

  for (const character of value) output += map[character] ?? character

  return output
}

/** Escapes sanitized text for one literal context with a single linear pass. */
export const escapePlaygroundText = (value: string, context: TextContext, quote: '"' | "'" = '"'): string => {
  switch (context) {
    case 'html-text':
      return escapeMap(value, { '&': '&amp;', '<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;' })
    case 'html-attribute':
      return escapeMap(value, { '&': '&amp;', [quote]: quote === '"' ? '&quot;' : '&#39;' })
    case 'js-string':
      return escapeMap(value, { '\\': '\\\\', [quote]: `\\${quote}` })
    case 'kotlin-string':
      return escapeMap(value, { $: '\\$', '"': '\\"', '\\': '\\\\' })
    case 'rust-format':
      return escapeMap(value, { '"': '\\"', '\\': '\\\\', '{': '{{', '}': '}}' })
    case 'swift-string':
      return escapeMap(value, { '"': '\\"', '\\': '\\\\' })
  }
}

const isHexColor = (value: string): boolean => /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/iu.test(value)

/** Source text is editable only when it is plain: no escapes, entities, interpolation or quotes. */
const isEditableText = (value: string): boolean =>
  value.length > 0 &&
  value.length <= playgroundLimits.maxTextLength &&
  /\p{L}/u.test(value) &&
  !/["'`\\$&<>{}]/u.test(value) &&
  sanitizePlaygroundText(value) === value

const stringContext = (syntax: Syntax): TextContext => {
  if (syntax === 'kotlin') return 'kotlin-string'

  if (syntax === 'rust') return 'rust-format'

  if (syntax === 'swift') return 'swift-string'

  return 'js-string'
}

const parseNumber = (raw: string): number | undefined => {
  const value = Number(raw)

  return Number.isFinite(value) ? value : undefined
}

const formatNumber = (input: string, original: string): string | undefined => {
  const parsed = parseNumber(input.trim())

  if (parsed === undefined) return undefined

  const clamped = Math.min(playgroundLimits.maxNumber, Math.max(-playgroundLimits.maxNumber, parsed))
  const decimal = original.includes('.')

  if (!decimal) return String(Math.round(clamped))

  const rounded = Math.round(clamped * 1_000_000) / 1_000_000

  return Number.isInteger(rounded) ? rounded.toFixed(1) : String(rounded)
}

// ---------------------------------------------------------------------------------------------
// Shared scanning primitives

const stringEnd = (source: string, start: number): number => {
  const quote = source[start]

  for (let cursor = start + 1; cursor < source.length; cursor += 1) {
    const character = source[cursor]

    if (character === '\\') cursor += 1
    else if (character === quote) return cursor + 1
    else if (character === '\n' && quote !== '`') return cursor
  }

  return source.length
}

const commentEnd = (source: string, start: number): number | undefined => {
  if (source.startsWith('//', start)) {
    const end = source.indexOf('\n', start)

    return end === -1 ? source.length : end
  }

  if (source.startsWith('/*', start)) {
    const end = source.indexOf('*/', start + 2)

    return end === -1 ? source.length : end + 2
  }

  return undefined
}

const balancedEnd = (source: string, start: number): number => {
  let depth = 0

  for (let cursor = start; cursor < source.length; cursor += 1) {
    const character = source[cursor]
    const comment = commentEnd(source, cursor)

    if (comment !== undefined) cursor = comment - 1
    else if (character === '"' || character === "'" || character === '`') cursor = stringEnd(source, cursor) - 1
    else if (character === '{') depth += 1
    else if (character === '}') {
      depth -= 1

      if (depth === 0) return cursor + 1
    }
  }

  return source.length
}

const skipSpace = (source: string, start: number): number => {
  let cursor = start

  while (isSpace(source[cursor])) cursor += 1

  return cursor
}

const readNumberToken = (source: string, start: number): number => {
  let cursor = start

  if (source[cursor] === '-') cursor += 1

  if (!isDigit(source[cursor])) return start

  while (isDigit(source[cursor])) cursor += 1

  if (source[cursor] === '.' && isDigit(source[cursor + 1])) {
    cursor += 1

    while (isDigit(source[cursor])) cursor += 1
  }

  return cursor
}

interface Draft {
  end: number
  kind: PlaygroundControlKind
  owner: string
  prop: string
  start: number
  value: string
  write: (value: string) => string | undefined
}

const stringLiteralDraft = (
  owner: string,
  prop: string,
  source: string,
  start: number,
  end: number,
  allowSingle: boolean,
  context: TextContext
): Draft | undefined => {
  const quote = source[start]

  if (quote !== '"' && !(allowSingle && quote === "'")) return undefined

  const inner = source.slice(start + 1, end - 1)

  if (source[end - 1] !== quote || inner.includes('\\') || inner.includes('$') || inner.includes('{')) {
    return undefined
  }

  const wrap = (value: string): string => `${quote}${value}${quote}`

  if (choiceProps.has(prop) && /^[a-z][\w-]*$/iu.test(inner)) {
    const style = enumStyle(inner)

    return {
      end,
      kind: 'choice',
      owner,
      prop,
      start,
      value: toKebab(inner),
      write: value => (/^[a-z][\da-z-]*$/u.test(value) ? wrap(formatEnum(value, style)) : undefined)
    }
  }

  if (colorProps.has(prop) && isHexColor(inner)) {
    return {
      end,
      kind: 'text',
      owner,
      prop,
      start,
      value: inner,
      write: value => (isHexColor(value) ? wrap(value) : undefined)
    }
  }

  if (textProps.has(prop) && isEditableText(inner)) {
    return {
      end,
      kind: 'text',
      owner,
      prop,
      start,
      value: inner,
      write: value => wrap(escapePlaygroundText(value, context, quote))
    }
  }

  return undefined
}

const numberDraft = (
  owner: string,
  prop: string,
  raw: string,
  start: number,
  end: number,
  wrap = (value: string) => value
): Draft | undefined => {
  // Choice props such as `size` stay numeric when the snippet writes a number (QRCode `size={160}`).
  if (blockedNumberProps.has(prop) || textProps.has(prop)) return undefined

  return {
    end,
    kind: 'number',
    owner,
    prop,
    start,
    value: raw,
    write: value => {
      const formatted = formatNumber(value, raw)

      return formatted === undefined ? undefined : wrap(formatted)
    }
  }
}

const toggleDraft = (
  owner: string,
  prop: string,
  invert: boolean,
  raw: boolean,
  start: number,
  end: number,
  wrap = (value: string) => value
): Draft => ({
  end,
  kind: 'toggle',
  owner,
  prop,
  start,
  value: String(invert ? !raw : raw),
  write: value => {
    if (value !== 'true' && value !== 'false') return

    const next = value === 'true'

    return wrap(String(invert ? !next : next))
  }
})

// ---------------------------------------------------------------------------------------------
// Markup scanner (Astro, React, React Native, Elements)

const tagStartAllowed = (source: string, index: number): boolean => {
  const previous = source[index - 1]

  return previous === undefined || isSpace(previous) || '(>{}?:&|'.includes(previous)
}

const markupAttributeDrafts = (
  owner: string,
  name: string,
  source: string,
  start: number,
  end: number,
  drafts: Draft[]
) => {
  const { invert, prop } = normalizeProp(name)
  const first = source[start]

  if (first === '"' || first === "'") {
    const inner = source.slice(start + 1, end - 1)
    const literal = stringLiteralDraft(owner, prop, source, start, end, true, 'html-attribute')

    if (literal) drafts.push(literal)
    else if (/^-?\d+(?:\.\d+)?$/u.test(inner)) {
      const draft = numberDraft(owner, prop, inner, start, end, value => `${first}${value}${first}`)

      if (draft) drafts.push(draft)
    }

    return
  }

  if (first !== '{') return

  const inner = source.slice(start + 1, end - 1).trim()
  const innerStart = source.indexOf(inner, start + 1)

  if (inner === 'true' || inner === 'false') {
    drafts.push(toggleDraft(owner, prop, invert, inner === 'true', start, end, value => `{${value}}`))
  } else if (/^-?\d+(?:\.\d+)?$/u.test(inner)) {
    const draft = numberDraft(owner, prop, inner, start, end, value => `{${value}}`)

    if (draft) drafts.push(draft)
  } else if ((inner.startsWith('"') || inner.startsWith("'")) && stringEnd(inner, 0) === inner.length) {
    const literal = stringLiteralDraft(owner, prop, source, innerStart, innerStart + inner.length, true, 'js-string')

    if (literal) drafts.push(literal)
  }
}

const scanMarkup = (source: string): Draft[] => {
  const drafts: Draft[] = []
  const stack: string[] = []
  let cursor = 0

  if (source.startsWith('---')) {
    const close = source.indexOf('\n---', 3)

    cursor = close === -1 ? source.length : close + 4
  }

  const readText = (from: number) => {
    let end = from

    while (end < source.length && source[end] !== '<' && source[end] !== '{' && source[end] !== '}') end += 1

    const raw = source.slice(from, end)
    const trimmed = raw.trim()
    const owner = stack[stack.length - 1]

    if (owner && trimmed && !trimmed.includes('\n') && isEditableText(trimmed)) {
      const start = from + raw.indexOf(trimmed)

      drafts.push({
        end: start + trimmed.length,
        kind: 'text',
        owner,
        prop: 'text',
        start,
        value: trimmed,
        write: value => escapePlaygroundText(value, 'html-text')
      })
    }

    return end
  }

  while (cursor < source.length && drafts.length < playgroundLimits.maxOccurrencesPerExample) {
    const character = source[cursor]

    if (source.startsWith('<!--', cursor)) {
      const end = source.indexOf('-->', cursor)

      cursor = end === -1 ? source.length : end + 3
      continue
    }

    if (character !== '<') {
      cursor += 1
      continue
    }

    if (source[cursor + 1] === '/') {
      const end = source.indexOf('>', cursor)

      stack.pop()
      cursor = end === -1 ? source.length : readText(end + 1)
      continue
    }

    if (!isLetter(source[cursor + 1]) || !tagStartAllowed(source, cursor)) {
      cursor += 1
      continue
    }

    let nameEnd = cursor + 1

    while (nameEnd < source.length && /[\w.:-]/u.test(source[nameEnd] ?? '')) nameEnd += 1

    const tagName = source.slice(cursor + 1, nameEnd)
    const lowerTag = tagName.toLowerCase()
    const owner = normalizeOwner(tagName.replaceAll('.', ''))
    let position = nameEnd
    let selfClosing = false
    let closed = false

    while (position < source.length) {
      position = skipSpace(source, position)

      const current = source[position]

      if (current === '>') {
        position += 1
        closed = true
        break
      }

      if (current === '/' && source[position + 1] === '>') {
        position += 2
        selfClosing = true
        closed = true
        break
      }

      if (current === '{') {
        position = balancedEnd(source, position)
        continue
      }

      let attributeEnd = position

      while (attributeEnd < source.length && /[\w:@.-]/u.test(source[attributeEnd] ?? '')) attributeEnd += 1

      if (attributeEnd === position) {
        position += 1
        continue
      }

      const attributeName = source.slice(position, attributeEnd)
      const afterName = skipSpace(source, attributeEnd)

      if (source[afterName] !== '=') {
        const { prop } = normalizeProp(attributeName)

        if (bareToggleProps.has(prop)) {
          const removeFrom = position - (isSpace(source[position - 1]) ? 1 : 0)

          drafts.push({
            end: attributeEnd,
            kind: 'toggle',
            owner,
            prop,
            start: removeFrom,
            value: 'true',
            write: value => {
              if (value === 'false') return ''
              return value === 'true' ? source.slice(removeFrom, attributeEnd) : undefined
            }
          })
        }

        position = attributeEnd
        continue
      }

      const valueStart = skipSpace(source, afterName + 1)
      const valueCharacter = source[valueStart]
      let valueEnd = valueStart

      if (valueCharacter === '"' || valueCharacter === "'") valueEnd = stringEnd(source, valueStart)
      else if (valueCharacter === '{') valueEnd = balancedEnd(source, valueStart)
      else while (valueEnd < source.length && !isSpace(source[valueEnd]) && source[valueEnd] !== '>') valueEnd += 1

      markupAttributeDrafts(owner, attributeName, source, valueStart, valueEnd, drafts)
      position = Math.max(valueEnd, valueStart + 1)
    }

    if (!closed) break

    if (lowerTag === 'script' || lowerTag === 'style') {
      const end = source.indexOf(`</${tagName}`, position)

      cursor = end === -1 ? source.length : end
      continue
    }

    if (!selfClosing && !voidTags.has(lowerTag)) stack.push(owner)

    cursor = readText(position)
  }

  return drafts
}

// ---------------------------------------------------------------------------------------------
// Code scanner (Dioxus rsx, SwiftUI, Compose, ArkUI)

interface Frame {
  component: string | undefined
}

const scanCode = (source: string, syntax: Syntax): Draft[] => {
  const drafts: Draft[] = []
  const frames: Frame[] = []
  let lastWord = ''
  let lastWordEnd = -1
  let lastSignificant = ''
  let cursor = 0

  const current = (): string | undefined => frames[frames.length - 1]?.component

  const readLiteral = (owner: string, name: string, start: number) => {
    const { invert, prop } = normalizeProp(name)
    const character = source[start]

    if (character === '"' || character === "'") {
      const end = stringEnd(source, start)
      const draft = stringLiteralDraft(owner, prop, source, start, end, syntax === 'ts', stringContext(syntax))

      if (draft) drafts.push(draft)

      return end
    }

    if (isDigit(character) || (character === '-' && isDigit(source[start + 1]))) {
      const end = readNumberToken(source, start)
      const raw = source.slice(start, end)
      const draft = numberDraft(owner, prop, raw, start, end)

      if (draft) drafts.push(draft)

      return end
    }

    if (source.startsWith('true', start) || source.startsWith('false', start)) {
      const raw = source.startsWith('true', start)
      const end = start + (raw ? 4 : 5)

      if (!isIdentifierCharacter(source[end])) drafts.push(toggleDraft(owner, prop, invert, raw, start, end))

      return end
    }

    // Enum literals: Swift `.primary`, Kotlin `ButtonVariant.Primary`, Rust `ButtonVariant::Primary`.
    let end = start

    while (end < source.length && /[\w.:]/u.test(source[end] ?? '')) end += 1

    const raw = source.slice(start, end)
    const separator = raw.includes('::') ? '::' : '.'
    const lastIndex = raw.lastIndexOf(separator)
    const member = lastIndex === -1 ? '' : raw.slice(lastIndex + separator.length)
    const prefix = lastIndex === -1 ? '' : raw.slice(0, lastIndex + separator.length)

    if (choiceProps.has(prop) && /^[A-Za-z]\w*$/u.test(member) && (prefix === '.' || /^[A-Z][\w.:]*$/u.test(prefix))) {
      const memberStart = start + prefix.length
      const style = enumStyle(member)

      drafts.push({
        end,
        kind: 'choice',
        owner,
        prop,
        start: memberStart,
        value: toKebab(member),
        write: value => (/^[a-z][\da-z-]*$/u.test(value) ? formatEnum(value, style) : undefined)
      })
    }

    // Leave unknown values such as closures and brackets to the main loop so frames stay balanced.
    return end
  }

  while (cursor < source.length && drafts.length < playgroundLimits.maxOccurrencesPerExample) {
    const character = source[cursor] ?? ''
    const comment = commentEnd(source, cursor)

    if (comment !== undefined) {
      cursor = comment
      continue
    }

    if (character === '"' || character === "'" || character === '`') {
      const owner = current()
      const start = cursor
      const end = stringEnd(source, cursor)
      const next = source[skipSpace(source, end)]
      const positional = lastSignificant === '(' || lastSignificant === '{' || lastSignificant === ','

      // Positional text: Swift `LumenButton("Save")`, Compose `Text("Save")`, rsx child `"Save"`.
      if (owner && positional && next !== ':' && next !== '=' && next !== '.' && next !== '+' && syntax !== 'ts') {
        const inner = source.slice(start + 1, end - 1)

        if (character === '"' && end - start >= 2 && source[end - 1] === '"' && isEditableText(inner)) {
          const context = stringContext(syntax)

          drafts.push({
            end,
            kind: 'text',
            owner,
            prop: 'text',
            start,
            value: inner,
            write: value => `"${escapePlaygroundText(value, context)}"`
          })
        }
      }

      cursor = end
      lastSignificant = '"'
      continue
    }

    if (isIdentifierCharacter(character) && !isDigit(character)) {
      let end = cursor

      while (end < source.length && isIdentifierCharacter(source[end])) end += 1

      const word = source.slice(cursor, end)
      const owner = current()
      const after = skipSpace(source, end)
      const separator = source[after]
      const named =
        owner !== undefined &&
        (lastSignificant === '(' || lastSignificant === '{' || lastSignificant === ',') &&
        ((separator === ':' && source[after + 1] !== ':') ||
          (syntax === 'kotlin' && separator === '=' && source[after + 1] !== '='))

      if (named) {
        cursor = readLiteral(owner, word, skipSpace(source, after + 1))
        lastSignificant = '"'
        continue
      }

      lastWord = word
      lastWordEnd = end
      cursor = end
      lastSignificant = 'w'
      continue
    }

    if (character === '(' || character === '{' || character === '[') {
      const gap = source.slice(lastWordEnd, cursor)
      const isComponent = isUpper(lastWord[0]) && lastWordEnd !== -1 && /^[\t !]*$/u.test(gap)
      // Trailing closures (`Card(...) {`) and plain rsx elements (`h1 { "Title" }`) belong to the
      // enclosing component, so their text edits that component.
      const rsxElement =
        syntax === 'rust' &&
        character === '{' &&
        lastSignificant === 'w' &&
        /^[a-z][\da-z]*$/u.test(lastWord) &&
        /^\s*$/u.test(gap)
      const inherit = character === '{' && (lastSignificant === '(' || rsxElement) ? current() : undefined

      frames.push({ component: isComponent && character !== '[' ? normalizeOwner(lastWord) : inherit })
      lastWord = ''
      lastSignificant = character
      cursor += 1
      continue
    }

    if (character === ')' || character === '}' || character === ']') {
      frames.pop()
      lastSignificant = character
      cursor += 1
      continue
    }

    if (character === ',' || character === '\n') {
      if (character === ',' || (syntax !== 'ts' && lastSignificant !== '(')) lastSignificant = ','
    } else if (!isSpace(character)) lastSignificant = character

    cursor += 1
  }

  return drafts
}

// ---------------------------------------------------------------------------------------------
// Language detection and assembly

export const detectPlaygroundSyntax = (label: string, code: string): Syntax => {
  const name = label.toLowerCase()

  if (name.includes('dioxus') || name.includes('rust') || code.includes('rsx!')) return 'rust'

  if (name.includes('swift') || name.includes('apple') || code.includes('import SwiftUI')) return 'swift'

  if (name.includes('compose') || name.includes('kotlin') || name.includes('android') || code.includes('@Composable')) {
    return 'kotlin'
  }

  if (name.includes('arkui') || name.includes('harmony') || code.includes('@Component')) return 'ts'

  return 'markup'
}

const assignKeys = (drafts: Draft[]): Occurrence[] => {
  const counts = new Map<string, number>()

  return [...drafts]
    .sort((left, right) => left.start - right.start)
    .map(draft => {
      const base = `${draft.owner}.${draft.prop}`
      const count = counts.get(base) ?? 0

      counts.set(base, count + 1)

      return {
        ...draft,
        key: count === 0 ? base : `${base}#${count + 1}`,
        write: value => draft.write(value) ?? ''
      } satisfies Occurrence
    })
}

const humanize = (key: string): string => {
  const [path = key, index] = key.split('#')
  const [owner = '', prop = ''] = path.split('.')
  const words = [...splitWords(owner), ...splitWords(prop)].join(' ')
  const label = words.charAt(0).toUpperCase() + words.slice(1)

  return index ? `${label} ${index}` : label
}

const validateValue = (control: PlaygroundControl, value: string | undefined): string => {
  if (value === undefined) return control.value

  if (control.kind === 'text') {
    if (isHexColor(control.value)) return isHexColor(value.trim()) ? value.trim() : control.value

    const clean = sanitizePlaygroundText(value)

    return clean || control.value
  }

  if (control.kind === 'number') return parseNumber(value.trim()) === undefined ? control.value : value.trim()

  if (control.kind === 'toggle') return value === 'true' || value === 'false' ? value : control.value

  return control.options?.includes(value) ? value : control.value
}

/**
 * Builds typed, cross-framework controls for a component's examples. `choices` may add documented
 * values for a key such as `Button.size`; without it, a choice only offers values the snippets use.
 */
export const createPlayground = (
  name: string,
  examples: PlaygroundExample[],
  choices: Readonly<Record<string, readonly string[]>> = {}
): Playground => {
  const parsed = examples.map(example => {
    const code = example.code.length > playgroundLimits.maxCodeLength ? '' : example.code
    const syntax = detectPlaygroundSyntax(example.label, code)
    const drafts = syntax === 'markup' ? scanMarkup(code) : scanCode(code, syntax)

    return { example, occurrences: assignKeys(drafts) }
  })

  const byKey = new Map<string, { kind: PlaygroundControlKind; options: Set<string>; prop: string; value: string }>()
  const conflicts = new Set<string>()

  // Choices on repeated parts (`Button.variant`, `Button.variant#2`) share every value seen.
  const sharedOptions = new Map<string, Set<string>>()

  for (const { occurrences } of parsed) {
    for (const occurrence of occurrences) {
      const entry = byKey.get(occurrence.key)
      const base = `${occurrence.owner}.${occurrence.prop}`

      if (occurrence.kind === 'choice')
        sharedOptions.set(base, (sharedOptions.get(base) ?? new Set()).add(occurrence.value))

      if (entry) {
        if (entry.kind === occurrence.kind) entry.options.add(occurrence.value)
        else conflicts.add(occurrence.key)
      } else {
        byKey.set(occurrence.key, {
          kind: occurrence.kind,
          options: new Set([occurrence.value]),
          prop: occurrence.prop,
          value: occurrence.value
        })
      }
    }
  }

  const controls: PlaygroundControl[] = []
  const subject = normalizeOwner(name.replaceAll(' ', ''))

  for (const [key, entry] of byKey) {
    if (conflicts.has(key)) continue

    if (entry.kind === 'choice') {
      for (const option of sharedOptions.get(key.split('#')[0] ?? key) ?? []) entry.options.add(option)

      // Only values that real snippets or the caller's component metadata use; nothing is guessed.
      for (const option of choices[key.split('#')[0] ?? key] ?? []) {
        const kebab = toKebab(option)

        if (/^[a-z][\da-z-]*$/u.test(kebab)) entry.options.add(kebab)
      }

      const options = [...entry.options].slice(0, playgroundLimits.maxOptions)

      if (options.length < 2) continue

      controls.push({ key, kind: 'choice', label: humanize(key), options, value: entry.value })
    } else controls.push({ key, kind: entry.kind, label: humanize(key), value: entry.value })
  }

  // The documented component's own props come first, then the rest in source order.
  const ordered = controls
    .map((control, index) => ({ control, index, rank: control.key.startsWith(`${subject}.`) ? 0 : 1 }))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .slice(0, playgroundLimits.maxControls)
    .map(({ control }) => control)

  const controlByKey = new Map(ordered.map(control => [control.key, control]))

  const render = (values: Record<string, string>): PlaygroundExample[] =>
    parsed.map(({ example, occurrences }) => {
      const parts: string[] = []
      let last = 0

      for (const occurrence of occurrences) {
        const control = controlByKey.get(occurrence.key)

        if (!control || occurrence.start < last) continue

        const value = validateValue(control, Object.hasOwn(values, control.key) ? values[control.key] : undefined)

        if (value === occurrence.value) continue

        const original = example.code.slice(occurrence.start, occurrence.end)
        const written = occurrence.write(value)
        const replacement = written === '' && occurrence.kind !== 'toggle' ? original : written

        parts.push(example.code.slice(last, occurrence.start), replacement)
        last = occurrence.end
      }

      parts.push(example.code.slice(last))

      return { code: parts.join(''), label: example.label }
    })

  return { controls: ordered, render }
}
