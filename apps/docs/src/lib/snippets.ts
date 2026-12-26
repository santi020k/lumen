import { lumenComponentNames, lumenTableRecordSlots, resolveLumenTableCellClasses } from '@santi020k/lumen-core'
import ts from 'typescript'

import { getDioxusExample } from '../data/dioxus'
import { reactHooksReference } from '../data/docs'
import { iconSnippet } from '../data/snippets/interactions'

export interface FrameworkSnippet {
  code: string
  label: string
  lang: 'astro' | 'html' | 'rust' | 'tsx'
}

export interface BuildSnippetsOptions {
  /** Adds the crate's compiled Dioxus example when one exists. Disable it for variant examples. */
  dioxus?: boolean
}

const lumenNames = new Set<string>(lumenComponentNames)

const isUppercase = (character: string | undefined): boolean =>
  character !== undefined && character >= 'A' && character <= 'Z'

const toKebabCase = (name: string): string => {
  const output: string[] = []

  for (let index = 0; index < name.length; index += 1) {
    const character = name[index] ?? ''
    const previous = name[index - 1]
    const next = name[index + 1]
    const afterWord = previous !== undefined && /[a-z0-9]/u.test(previous)
    const beforeWord = isUppercase(previous) && next !== undefined && /[a-z]/u.test(next)

    if (isUppercase(character) && (afterWord || beforeWord)) output.push('-')

    output.push(character.toLowerCase())
  }

  return output.join('')
}

const valueDefaultTags = ['Checkbox', 'DatePicker', 'Input', 'InputOTP', 'Slider', 'Switch', 'Textarea']

const valueDefaultPattern = new RegExp(`<(${valueDefaultTags.join('|')})([^>]*?) value="`, 'g')

const splitExample = (raw: string) => {
  const match = /^---\n([\S\s]*?)\n---\n\n?([\S\s]*)$/.exec(raw.trim())
  const frontmatter = match?.[1]
  const body = match?.[2]

  if (frontmatter === undefined || body === undefined) return { body: raw.trim(), frontmatter: '' }

  return { body: body.trim(), frontmatter: frontmatter.trim() }
}

interface MarkupTag {
  closing: boolean
  end: number
  name: string
  nameEnd: number
  selfClosing: boolean
}

const isWhitespace = (character: string | undefined): boolean => character !== undefined && /\s/u.test(character)

const quotedEnd = (source: string, start: number): number => {
  const quote = source[start]

  for (let cursor = start + 1; cursor < source.length; cursor += 1) {
    if (source[cursor] === '\\') cursor += 1
    else if (source[cursor] === quote) return cursor + 1
  }

  return source.length
}

const isQuote = (character: string | undefined): boolean => character === '"' || character === "'" || character === '`'

const delimitedEnd = (source: string, start: number, delimiter: string): number => {
  const end = source.indexOf(delimiter, start)

  return end === -1 ? source.length : end + delimiter.length
}

const commentEnd = (source: string, start: number): number | undefined => {
  if (source.startsWith('/*', start)) return delimitedEnd(source, start + 2, '*/')

  if (source.startsWith('//', start)) return delimitedEnd(source, start + 2, '\n')

  return undefined
}

// Advance monotonically even when an example contains an unfinished expression.
const expressionEnd = (source: string, start: number): number => {
  let depth = 1
  let cursor = start + 1

  while (cursor < source.length) {
    const character = source[cursor]

    if (isQuote(character)) {
      cursor = quotedEnd(source, cursor)

      continue
    }

    const afterComment = commentEnd(source, cursor)

    if (afterComment !== undefined) {
      cursor = afterComment

      continue
    }

    if (character === '{') depth += 1
    else if (character === '}') depth -= 1

    cursor += 1

    if (depth === 0) return cursor
  }

  return source.length
}

const isNameCharacter = (character: string | undefined): boolean => character !== undefined && /[\w:-]/u.test(character)

const markupTag = (source: string, start: number): MarkupTag | undefined => {
  let cursor = start + 1
  const closing = source[cursor] === '/'

  if (closing) cursor += 1

  const nameStart = cursor

  while (isNameCharacter(source[cursor])) cursor += 1

  if (cursor === nameStart) return undefined

  const name = source.slice(nameStart, cursor)
  const nameEnd = cursor

  while (cursor < source.length) {
    const character = source[cursor]

    if (isQuote(character)) {
      cursor = quotedEnd(source, cursor)

      continue
    }

    if (character === '{') {
      cursor = expressionEnd(source, cursor)

      continue
    }

    if (character === '>') {
      return { closing, end: cursor + 1, name, nameEnd, selfClosing: source[cursor - 1] === '/' }
    }

    cursor += 1
  }

  return undefined
}

interface MarkupReplacement {
  end: number
  text: string
}

type MarkupTransform = (tag: MarkupTag, start: number) => MarkupReplacement

const transformMarkup = (source: string, transform: MarkupTransform): string => {
  const output: string[] = []
  let cursor = 0

  while (cursor < source.length) {
    const start = source.indexOf('<', cursor)

    if (start === -1) {
      output.push(source.slice(cursor))

      break
    }

    output.push(source.slice(cursor, start))

    if (source.startsWith('<!--', start)) {
      cursor = delimitedEnd(source, start + 4, '-->')

      output.push(source.slice(start, cursor))

      continue
    }

    const tag = markupTag(source, start)

    if (!tag) {
      const nameStart = source[start + 1] === '/' ? start + 2 : start + 1

      if (isNameCharacter(source[nameStart])) {
        output.push(source.slice(start))

        break
      }

      output.push('<')

      cursor = start + 1

      continue
    }

    const replacement = transform(tag, start)

    output.push(replacement.text)

    cursor = replacement.end
  }

  return output.join('')
}

const embeddedBlockEnd = (source: string, start: number, name: string): number => {
  let cursor = start

  while (cursor < source.length) {
    const end = source.indexOf(`</${name}`, cursor)

    if (end === -1) return source.length

    const closing = markupTag(source, end)

    if (closing?.name === name) return closing.end

    cursor = closing?.end ?? source.length
  }

  return source.length
}

const stripEmbeddedAstroBlocks = (source: string): string => {
  const lower = source.toLowerCase()

  return transformMarkup(source, (tag, start) => {
    const name = tag.name.toLowerCase()

    if (!tag.closing && (name === 'script' || name === 'style')) {
      return { end: embeddedBlockEnd(lower, tag.end, name), text: '' }
    }

    return { end: tag.end, text: source.slice(start, tag.end) }
  }).trim()
}

const elementsAttributeValue = (value: string): string => {
  if (!value.startsWith('{') || !value.endsWith('}')) return value

  const expression = value.slice(1, -1).trim()

  if (/^-?\d+(?:\.\d+)?$/u.test(expression)) return `"${expression}"`

  // Preserve expressions instead of discarding consumer data. Examples needing
  // data bindings still require a framework-specific override below.
  return value
}

const whitespaceEnd = (source: string, start: number): number => {
  let cursor = start

  while (isWhitespace(source[cursor])) cursor += 1

  return cursor
}

const attributeNameEnd = (source: string, start: number): number => {
  let cursor = start

  while (cursor < source.length) {
    const character = source[cursor]

    if (isWhitespace(character) || character === '=' || character === '{') break

    cursor += 1
  }

  return cursor
}

const attributeValueEnd = (source: string, start: number): number => {
  const character = source[start]

  if (character === '{') return expressionEnd(source, start)

  if (isQuote(character)) return quotedEnd(source, start)

  let cursor = start

  while (cursor < source.length && !isWhitespace(source[cursor])) cursor += 1

  return cursor
}

const elementsAttribute = (source: string, start: number): MarkupReplacement => {
  const nameEnd = attributeNameEnd(source, start)

  if (source[nameEnd] === '{') {
    const end = expressionEnd(source, nameEnd)

    return { end, text: source.slice(start, end) }
  }

  const name = source.slice(start, nameEnd)
  const mappedName = name === 'defaultValue' ? 'value' : toKebabCase(name)
  const afterName = whitespaceEnd(source, nameEnd)

  if (source[afterName] !== '=') return { end: afterName, text: mappedName + source.slice(nameEnd, afterName) }

  const valueStart = whitespaceEnd(source, afterName + 1)
  const end = attributeValueEnd(source, valueStart)
  const value = elementsAttributeValue(source.slice(valueStart, end))

  return { end, text: `${mappedName}${source.slice(nameEnd, valueStart)}${value}` }
}

const elementsAttributes = (source: string): string => {
  const output: string[] = []
  let cursor = 0

  while (cursor < source.length) {
    const nameStart = whitespaceEnd(source, cursor)
    const attribute = elementsAttribute(source, nameStart)

    output.push(source.slice(cursor, nameStart), attribute.text)

    cursor = attribute.end
  }

  return output.join('').trimEnd()
}

const usedComponents = (body: string): string[] => {
  const used = new Set<string>()

  for (const match of body.matchAll(/<([A-Z][A-Za-z]*)\b/g)) {
    const name = match[1]

    if (name !== undefined && lumenNames.has(name)) used.add(name)
  }

  return [...used].sort((a, b) => a.localeCompare(b))
}

const toAstroSnippet = (raw: string): string => {
  const { body, frontmatter } = splitExample(raw)

  return `---\n${frontmatter.trim()}\n---\n\n${body.trim()}\n`
}

const uppercaseCssSegment = (_match: string, letter: string) => letter.toUpperCase()

const toCssCamelCase = (property: string) =>
  property.startsWith('--') ? property : property.replaceAll(/-([a-z])/g, uppercaseCssSegment)

const toReactStyleObject = (css: string) => {
  const declarations = css
    .split(';')
    .map(declaration => declaration.trim())
    .filter(Boolean)
    .map(declaration => {
      const separatorIndex = declaration.indexOf(':')

      const property = toCssCamelCase(declaration.slice(0, separatorIndex).trim())

      const value = declaration.slice(separatorIndex + 1).trim()

      return `${JSON.stringify(property)}: ${JSON.stringify(value)}`
    })

  return `{{ ${declarations.join(', ')} }}`
}

const expandAstroShorthand = (source: string): string =>
  transformMarkup(source, (tag, start) => {
    if (tag.closing) return { end: tag.end, text: source.slice(start, tag.end) }

    const output = [source.slice(start, tag.nameEnd)]
    let cursor = tag.nameEnd

    while (cursor < tag.end) {
      const character = source[cursor]

      if (isQuote(character)) {
        const end = quotedEnd(source, cursor)

        output.push(source.slice(cursor, end))

        cursor = end
      } else if (character === '{') {
        const end = expressionEnd(source, cursor)
        const expression = source.slice(cursor + 1, end - 1)
        const shorthand = /^[A-Za-z_$][\w$]*$/u.test(expression) && isWhitespace(source[cursor - 1])

        output.push(shorthand ? `${expression}={${expression}}` : source.slice(cursor, end))

        cursor = end
      } else {
        output.push(character ?? '')

        cursor += 1
      }
    }

    return { end: tag.end, text: output.join('') }
  })

const normalizeReactTextarea = (source: string): string =>
  transformMarkup(source, (tag, start) => {
    if (tag.name !== 'Textarea' || tag.closing || tag.selfClosing)
      return { end: tag.end, text: source.slice(start, tag.end) }

    let closing = tag.end

    while (closing < source.length && source[closing] !== '<' && source[closing] !== '{') closing += 1

    const value = source.slice(tag.end, closing)

    if (!source.startsWith('</Textarea>', closing)) return { end: tag.end, text: source.slice(start, tag.end) }

    return {
      end: closing + '</Textarea>'.length,
      text: `${source.slice(start, tag.end - 1)} defaultValue={${JSON.stringify(value)}} />`
    }
  })

// Native fields take React's readOnly. Rating keeps the lowercase readonly prop it has in every adapter.
const lowercaseReadonlyComponents = new Set(['Rating'])

const renameReactReadOnly = (source: string): string =>
  transformMarkup(source, (tag, start) => {
    const text = source.slice(start, tag.end)

    if (tag.closing || lowercaseReadonlyComponents.has(tag.name)) return { end: tag.end, text }

    return { end: tag.end, text: text.replaceAll(/(?<=\s)readonly(?=[\s/>])/gu, 'readOnly') }
  })

const toReactBody = (body: string, styles: string[]) =>
  renameReactReadOnly(expandAstroShorthand(normalizeReactTextarea(body)))
    .replaceAll(valueDefaultPattern, '<$1$2 defaultValue="')
    .replaceAll(/(?<=\s)style="([^"]*)"/g, (_match, css: string) => {
      const value = toReactStyleObject(css)

      if (!css.includes('--')) return `style=${value}`

      const name = `exampleStyle${styles.length}`

      styles.push(`const ${name}: CSSProperties & Record<\`--\${string}\`, string | number> = ${value.slice(1, -1)}`)

      return `style={${name}}`
    })
    .replaceAll(/(?<=\s)class=/g, 'className=')
    .replaceAll(/(?<=\s)for=/g, 'htmlFor=')
    .replaceAll(/(?<=\s)checked(?=[\s/>])/g, 'defaultChecked')
    .replaceAll(/(?<=\s)stroke-width=/g, 'strokeWidth=')
    .replaceAll(/(?<=\s)stop-color=/g, 'stopColor=')
    .replaceAll(/(?<=\s)stop-opacity=/g, 'stopOpacity=')
    .replaceAll(/(?<=\s)maxlength=/g, 'maxLength=')
    .replaceAll(/(?<=\s)inputmode=/g, 'inputMode=')
    .replaceAll(/(?<=\s)tabindex=/g, 'tabIndex=')
    .replaceAll(/(?<=\s)contenteditable=/g, 'contentEditable=')
    .replaceAll(/(?<=\s)spellcheck=/g, 'spellCheck=')
    .replaceAll(/(?<=\s)autocomplete=/g, 'autoComplete=')
    .replaceAll(/(?<=\s)datetime=/g, 'dateTime=')
    .replaceAll(/(?<=\s)colspan=/g, 'colSpan=')
    .replaceAll(/(?<=\s)rowspan=/g, 'rowSpan=')
    .replaceAll(/(?<=\s)(tabIndex|aria-level|colSpan|rowSpan)="(-?\d+)"/g, '$1={$2}')
    .replaceAll(/<!--([\s\S]*?)-->/g, '{/*$1*/}')

const reactDeclarations = (frontmatter: string): string => {
  const source = ts.createSourceFile('example.ts', frontmatter, ts.ScriptTarget.Latest, true)

  return source.statements
    .filter(
      statement =>
        !ts.isImportDeclaration(statement) ||
        !ts.isStringLiteral(statement.moduleSpecifier) ||
        statement.moduleSpecifier.text !== '@santi020k/lumen-astro'
    )
    .map(statement => statement.getFullText(source).trim())
    .join('\n\n')
}

const toReactSnippet = (body: string, frontmatter: string): string => {
  const cleanBody = stripEmbeddedAstroBlocks(body)
  const components = usedComponents(cleanBody)
  const source = ts.createSourceFile('example.ts', frontmatter, ts.ScriptTarget.Latest, true)

  const imports = source.statements.filter(
    statement =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === '@santi020k/lumen-astro'
  )

  const importLine =
    imports.length > 0
      ? imports
          .map(statement => statement.getText(source).replaceAll('@santi020k/lumen-astro', '@santi020k/lumen-react'))
          .join('\n')
      : `import { ${components.join(', ')} } from '@santi020k/lumen-react'`

  const styles: string[] = []

  const indented = toReactBody(cleanBody, styles)
    .split('\n')
    .map(line => (line ? `    ${line}` : line))
    .join('\n')

  const declarations = [reactDeclarations(frontmatter), ...styles].filter(Boolean).join('\n\n')

  const styleImport = styles.length > 0 ? "import type { CSSProperties } from 'react'\n" : ''

  return `${styleImport}${importLine}\n\n${declarations ? `${declarations}\n\n` : ''}export const Example = () => (\n  <>\n${indented}\n  </>\n)\n`
}

const elementsHeader = `<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()
</script>`

const elementsRegistration = (registrations?: string[]): string =>
  registrations
    ? `<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements([${registrations.map(name => `'${name}'`).join(', ')}])
</script>`
    : elementsHeader

const elementsTagName = (name: string): string => {
  if (name === 'Form') return 'form'

  return lumenNames.has(name) ? `lumen-${toKebabCase(name)}` : name
}

const elementsTag = (source: string, tag: MarkupTag): string => {
  const name = elementsTagName(tag.name)

  if (tag.closing) return `</${name}>`

  const sourceAttributes = source.slice(tag.nameEnd, tag.end - (tag.selfClosing ? 2 : 1))
  const attributes = elementsAttributes(
    tag.name === 'Grid' ? elementsGridAttributes(sourceAttributes) : sourceAttributes
  )
  const formBehavior = tag.name === 'Form' ? ' data-ui-form' : ''
  const requiresClosingTag = name.startsWith('lumen-') || name === 'form'
  const ending = tag.selfClosing && !requiresClosingTag ? '/>' : '>'
  const closing = tag.selfClosing && requiresClosingTag ? `</${name}>` : ''

  return `<${name}${formBehavior}${attributes}${ending}${closing}`
}

const escapeElementsText = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

const isBooleanTrue = (value: string | undefined): boolean => value === undefined || value === '{true}'

// TableCell is an Astro and React part. A custom element can't sit in a table row, so the Elements
// example writes the native cell with the classes, numeric marker and label TableCell renders.
const elementsTableCell = (source: string, tag: MarkupTag): { element: 'td' | 'th'; text: string } => {
  // Parse only the tag's attributes, so a bare boolean before `>` ends at the tag.
  const attributeSource = source.slice(tag.nameEnd, tag.end - (tag.selfClosing ? 2 : 1))
  const options: {
    header: boolean
    label?: string
    numeric: boolean
    record?: string
    scope?: string
    secondary: boolean
  } = {
    header: false,
    numeric: false,
    secondary: false
  }
  const passthrough: string[] = []
  const classes: string[] = []
  let cursor = 0

  while (cursor < attributeSource.length) {
    const start = whitespaceEnd(attributeSource, cursor)

    if (start >= attributeSource.length) break

    const attribute = snippetAttribute(attributeSource, start)
    const text = quotedAttributeContent(attribute.value)

    if (attribute.name === 'header') options.header = isBooleanTrue(attribute.value)
    else if (attribute.name === 'numeric') options.numeric = isBooleanTrue(attribute.value)
    else if (attribute.name === 'secondary') options.secondary = isBooleanTrue(attribute.value)
    else if (attribute.name === 'record' && text !== undefined) options.record = text
    else if (attribute.name === 'label' && text !== undefined) options.label = text
    else if (attribute.name === 'class' && text !== undefined) classes.push(text)
    else {
      if (attribute.name === 'scope') options.scope = text ?? ''
      passthrough.push(elementsAttributes(attributeSource.slice(cursor, attribute.end)))
    }

    cursor = attribute.end
  }

  const element = options.header ? 'th' : 'td'
  const record = lumenTableRecordSlots.find(slot => slot === options.record)
  const className = [...resolveLumenTableCellClasses({ ...options, record }), ...classes].join(' ')
  const attributes = [
    className ? ` class="${className}"` : '',
    options.numeric ? ' data-numeric="true"' : '',
    options.header && options.scope === undefined ? ' scope="col"' : '',
    passthrough.join('')
  ].join('')
  const label =
    options.label && !options.header
      ? `<span class="ui-table__label" aria-hidden="true">${escapeElementsText(options.label)}</span>`
      : ''

  return { element, text: `<${element}${attributes}>${label}${tag.selfClosing ? `</${element}>` : ''}` }
}

const toElementsSnippet = (body: string, registrations?: string[]): string => {
  const source = stripEmbeddedAstroBlocks(body)
  const tableCells: ('td' | 'th')[] = []

  const output = transformMarkup(source, tag => {
    if (tag.name !== 'TableCell') return { end: tag.end, text: elementsTag(source, tag) }

    if (tag.closing) return { end: tag.end, text: `</${tableCells.pop() ?? 'td'}>` }

    const cell = elementsTableCell(source, tag)

    if (!tag.selfClosing) tableCells.push(cell.element)

    return { end: tag.end, text: cell.text }
  })

  return `${elementsRegistration(registrations)}\n\n${output}\n`
}

const elementsDataCharts = new Set([
  'BarChart',
  'CalendarHeatmap',
  'ComboChart',
  'Heatmap',
  'LineChart',
  'PieChart',
  'RangeChart',
  'ScatterChart',
  'Sparkline',
  'Histogram',
  'WaterfallChart'
])

const snippetAttribute = (body: string, start: number) => {
  if (body[start] === '{') {
    const end = expressionEnd(body, start)
    const expression = body.slice(start + 1, end - 1).trim()

    return { end, expression, name: expression, value: undefined }
  }

  const nameEnd = attributeNameEnd(body, start)
  const afterName = whitespaceEnd(body, nameEnd)
  const valueStart = body[afterName] === '=' ? whitespaceEnd(body, afterName + 1) : undefined
  const end = valueStart === undefined ? nameEnd : attributeValueEnd(body, valueStart)

  const expression =
    valueStart !== undefined && body[valueStart] === '{' ? body.slice(valueStart + 1, end - 1).trim() : undefined

  const value = valueStart === undefined ? undefined : body.slice(valueStart, end)

  return { end, expression, name: body.slice(start, nameEnd), value }
}

const quotedAttributeContent = (value: string | undefined): string | undefined => {
  if (!value || !['"', "'"].includes(value[0] ?? '') || value.at(-1) !== value[0]) return undefined

  return value.slice(1, -1)
}

// Grid's Elements adapter reads its minimum from CSS, not a min-item-width attribute.
const elementsGridAttributes = (source: string): string => {
  const attributes: { name: string; source: string; value: string | undefined }[] = []
  let cursor = 0

  while (cursor < source.length) {
    const start = whitespaceEnd(source, cursor)

    if (start >= source.length) break

    const attribute = snippetAttribute(source, start)

    attributes.push({ name: attribute.name, source: source.slice(cursor, attribute.end), value: attribute.value })

    cursor = attribute.end
  }

  const minimum = quotedAttributeContent(attributes.find(attribute => attribute.name === 'minItemWidth')?.value)
  const styleAttribute = attributes.find(attribute => attribute.name === 'style')
  const style = quotedAttributeContent(styleAttribute?.value)

  // Preserve expressions for an explicit framework example instead of guessing their CSS value.
  if (minimum === undefined || (styleAttribute && style === undefined)) return source

  const trimmedStyle = style?.trim() ?? ''
  const existingStyle = trimmedStyle.endsWith(';') ? trimmedStyle.slice(0, -1) : trimmedStyle
  const gridStyle = [existingStyle, minimum ? `--ui-grid-min: ${minimum}` : ''].filter(Boolean).join('; ')
  const otherAttributes = attributes
    .filter(attribute => attribute.name !== 'minItemWidth' && attribute.name !== 'style')
    .map(attribute => attribute.source)
    .join('')

  return `${otherAttributes}${gridStyle ? ` style="${gridStyle.replaceAll('"', '&quot;')}"` : ''}`
}

const statContentChild = (name: string, value: string | undefined): string | undefined => {
  if (!['label', 'value'].includes(name) || !value || !['"', "'"].includes(value[0] ?? '')) return undefined

  const component = name === 'label' ? 'StatLabel' : 'StatValue'
  const text = value.slice(1, -1).replaceAll('<', '&lt;').replaceAll('>', '&gt;')

  return `<${component}>${text}</${component}>`
}

const elementsStatContent = (body: string): string =>
  transformMarkup(body, (tag, start) => {
    if (tag.name !== 'Stat' || !tag.selfClosing) return { end: tag.end, text: body.slice(start, tag.end) }

    const attributes: string[] = []
    const children: string[] = []
    const end = tag.end - 2
    let cursor = tag.nameEnd

    while (cursor < end) {
      const nameStart = whitespaceEnd(body, cursor)

      if (nameStart >= end) break

      const attribute = snippetAttribute(body, nameStart)
      const child = statContentChild(attribute.name, attribute.value)

      if (child) children.push(child)
      else attributes.push(body.slice(cursor, attribute.end))

      cursor = attribute.end
    }

    return { end: tag.end, text: `<Stat${attributes.join('')}>${children.join('')}</Stat>` }
  })

// Function props can't be attributes, so copied Elements examples assign them to element properties.
const elementsChartProperties: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  CalendarHeatmap: { formatDate: 'dateFormatter' }
}

const chartDataBinding = (body: string, name: string, attribute: string, id: string) => {
  let expression = attribute
  const properties: { expression: string; property: string }[] = []

  const markup = transformMarkup(body, (tag, start) => {
    if (tag.closing || tag.name !== name) return { end: tag.end, text: body.slice(start, tag.end) }

    const attributes: string[] = []
    const attributesEnd = tag.end - (tag.selfClosing ? 2 : 1)
    let cursor = tag.nameEnd

    while (cursor < attributesEnd) {
      const nameStart = whitespaceEnd(body, cursor)

      if (nameStart >= attributesEnd) break

      const binding = snippetAttribute(body, nameStart)

      const property = elementsChartProperties[name]?.[binding.name]

      if (binding.name === attribute && binding.expression !== undefined) {
        expression = binding.expression
      } else if (property && binding.expression !== undefined) {
        properties.push({ expression: binding.expression, property })
      } else {
        attributes.push(body.slice(cursor, binding.end))
      }

      cursor = binding.end
    }

    return {
      end: tag.end,
      text: `<${name} id="${id}"${attributes.join('')}${tag.selfClosing ? ' />' : '>'}`
    }
  })

  return { expression, markup, properties }
}

const toElementsDataChartSnippet = (name: string, body: string, frontmatter: string): string => {
  let attribute = ['CalendarHeatmap', 'Heatmap', 'RangeChart', 'WaterfallChart'].includes(name) ? 'data' : 'series'

  if (name === 'Histogram') attribute = 'bins'
  else if (name === 'Sparkline') attribute = 'values'

  const id = `example-${toKebabCase(name)}`
  const exampleBody = name === 'Sparkline' ? elementsStatContent(body) : body
  const binding = chartDataBinding(exampleBody, name, attribute, id)
  const dataExpression = name === 'PieChart' ? `[${binding.expression}]` : binding.expression
  const markup = toElementsSnippet(binding.markup, usedComponents(binding.markup))

  const declarations = ts
    .transpileModule(reactDeclarations(frontmatter), {
      compilerOptions: { target: ts.ScriptTarget.ESNext }
    })
    .outputText.trim()

  return `${markup}
<script type="module">
${declarations}

const chart = document.getElementById('${id}')
${binding.properties.map(({ expression, property }) => `\nif (chart) chart.${property} = ${expression}\n`).join('')}
chart?.setAttribute('${attribute}', JSON.stringify(${dataExpression}))
</script>
`
}

const compoundDialogReactExample = `'use client'

import { useState } from 'react'
import { Button, Dialog, DialogBody, DialogClose, DialogFooter, DialogHeader, DialogTitle, Input } from '@santi020k/lumen-react'

export function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit record</Button>
      <Dialog open={open} onOpenChange={setOpen} aria-labelledby="record-title">
        <DialogHeader><DialogTitle id="record-title">Edit record</DialogTitle></DialogHeader>
        <DialogBody><Input name="name" aria-label="Name" /></DialogBody>
        <DialogFooter><DialogClose variant="outline">Close preview</DialogClose></DialogFooter>
      </Dialog>
    </>
  )
}
`

const reactOverrides: Record<string, string> = {
  Thread: `'use client'

import { useId, useState } from 'react'
import { Badge, Button, Thread } from '@santi020k/lumen-react'

export function Example() {
  const from = useId()
  const to = useId()
  const [count, setCount] = useState(0)
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <Button id={from} onClick={() => setCount(value => value + 1)}>Add</Button>
      <Thread from={from} to={to} variant="dotted" />
      <Badge id={to} role="status">Cart {count}</Badge>
    </div>
  )
}
`,
  VoiceRecorder: `'use client'

import { useState } from 'react'
import { Attachment, PromptComposer, VoiceRecorder } from '@santi020k/lumen-react'

export function Example() {
  const [note, setNote] = useState<File | null>(null)

  return (
    <PromptComposer action="/messages" encType="multipart/form-data" label="Message">
      <VoiceRecorder label="Voice note" name="voice" maxSeconds={60}
        onRecordingChange={({ file }) => setNote(file)} />
      {note && <Attachment>{note.name}</Attachment>}
    </PromptComposer>
  )
}
`,
  ReorderableList: `'use client'

import { ReorderableList } from '@santi020k/lumen-react'

export function Example() {
  return (
    <ReorderableList
      label="Gallery order"
      moveButtons
      defaultItems={[
        { id: 'cover', label: 'Cover photo', description: 'Shown first in the gallery' },
        { id: 'harbor', label: 'Harbor at dawn' },
        { id: 'market', label: 'Market street' },
        { id: 'summit', label: 'Summit trail' },
        { id: 'archive', label: 'Archived draft', disabled: true }
      ]}
    />
  )
}
`,
  SelectionBar: `'use client'

import { useState } from 'react'
import { Button, Checkbox, Label, SelectionBar, Stack } from '@santi020k/lumen-react'

const photos = ['Harbor at dawn', 'Market street', 'Summit trail', 'Night ferry']

export function Example() {
  const [selected, setSelected] = useState<string[]>(photos.slice(0, 2))

  return (
    <Stack gap="related">
      {photos.map((photo, index) => (
        <Label htmlFor={\`photo-\${index}\`} key={photo}>
          <Checkbox
            checked={selected.includes(photo)}
            id={\`photo-\${index}\`}
            name="photos"
            value={photo}
            onChange={event => {
              const checked = event.currentTarget.checked
              setSelected(current => checked ? [...current, photo] : current.filter(value => value !== photo))
            }}
          />
          {photo}
        </Label>
      ))}
      <SelectionBar
        clearOnEscape
        count={selected.length}
        label={{ one: '{count} photo selected', other: '{count} photos selected' }}
        onClear={() => setSelected([])}
      >
        <Button onClick={() => setSelected([])} size="sm" variant="outline">Done selecting</Button>
      </SelectionBar>
    </Stack>
  )
}
`,
  DotSurface: `'use client'

import { useState } from 'react'
import { Button, Card, DotSurface, type DotSurfaceProps } from '@santi020k/lumen-react'

const labels = { error: 'The card could not be added', pending: 'Adding your card', ready: 'Card added' }

export function Example() {
  const [status, setStatus] = useState<NonNullable<DotSurfaceProps['status']>>('pending')

  // Set the status from your own request instead of these buttons.
  return (
    <>
      <DotSurface label={labels[status]} status={status}>
        <Card>Lumen Pay •••• 4821</Card>
      </DotSurface>
      <span aria-hidden="true">{labels[status]}</span>
      <Button onClick={() => setStatus('ready')}>Finish</Button>
      <Button onClick={() => setStatus('error')} variant="secondary">Fail</Button>
      <Button onClick={() => setStatus('pending')} variant="ghost">Start again</Button>
    </>
  )
}
`,
  DotProgress: `'use client'

import { useState } from 'react'
import { Button, DotProgress } from '@santi020k/lumen-react'

const euros = new Intl.NumberFormat('en', { currency: 'EUR', maximumFractionDigits: 0, style: 'currency' })

export function Example() {
  const [{ pending, saved }, setSavings] = useState({ pending: 80, saved: 620 })
  const waiting = pending > 0 ? \`, \${euros.format(pending)} on the way\` : ''
  const summary = \`\${euros.format(saved)} of \${euros.format(1000)}\${waiting}\`

  return (
    <>
      <DotProgress
        label="Trip savings"
        max={1000}
        pending={pending}
        value={saved}
        valueLabel={summary}
      />
      <span aria-hidden="true">{summary}</span>
      <Button disabled={!pending} onClick={() => setSavings({ pending: 0, saved: saved + pending })}>Confirm €80</Button>
      <Button onClick={() => setSavings({ pending: 0, saved: 1000 })} variant="secondary">Reach the goal</Button>
      <Button onClick={() => setSavings({ pending: 80, saved: 620 })} variant="ghost">Start again</Button>
    </>
  )
}
`,
  DotGlobe: `'use client'

import { useState } from 'react'
import type { LumenDotGlobeRoute } from '@santi020k/lumen-core'
import { Button, DotGlobe } from '@santi020k/lumen-react'

const routes: LumenDotGlobeRoute[] = [
  { from: 'CO', to: 'ES', status: 'done' },
  { from: 'CO', to: 'PE', status: 'done' },
  { from: 'ES', to: 'MA', status: 'done' },
  { from: 'CO', to: 'JP', status: 'planned' },
  { from: 'JP', to: 'AU', status: 'planned' }
]

export function Example() {
  const [selected, setSelected] = useState<string>()

  return (
    <>
      <DotGlobe label="Trips so far and next" routes={routes} selected={selected} />
      <Button onClick={() => setSelected('CO-ES')} variant="secondary">Spain</Button>
      <Button onClick={() => setSelected('CO-JP')} variant="secondary">Japan</Button>
    </>
  )
}
`,
  DotChart: `'use client'

import { useState } from 'react'
import { DotChart, Segmented } from '@santi020k/lumen-react'

const replies = [
  { city: 'Bogotá', label: 'Ana', reply: 'Yes' },
  { city: 'Bogotá', label: 'Luis', reply: 'No' },
  { city: 'Bogotá', label: 'Sofía', pending: true, reply: 'Yes' },
  { city: 'Medellín', label: 'Marco', reply: 'Yes' },
  { city: 'Medellín', label: 'Emma', reply: 'Maybe' },
  { city: 'Cali', label: 'Lucía', reply: 'Yes' }
]

export function Example() {
  const [groupBy, setGroupBy] = useState('city')

  return (
    <>
      <DotChart
        colorBy="reply"
        data={replies}
        {...(groupBy === 'none' ? {} : { groupBy })}
        label="Replies to the invitation"
      />
      <Segmented
        aria-label="Group the replies"
        name="reply-groups"
        onValueChange={setGroupBy}
        options={[
          { label: 'By city', value: 'city' },
          { label: 'By reply', value: 'reply' },
          { label: 'All together', value: 'none' }
        ]}
        value={groupBy}
      />
    </>
  )
}
`,
  DotVeil: `import { Card, CardContent, CardDescription, CardHeader, CardTitle, DotVeil } from '@santi020k/lumen-react'

// The page contains the covered text. Use SecretValue for a value that must not be in the page.
export const Example = () => (
  <Card>
    <CardHeader>
      <CardTitle as="h3">The Last Lantern</CardTitle>
      <CardDescription>A harbor town loses its light on the longest night of the year.</CardDescription>
    </CardHeader>
    <CardContent>
      <DotVeil label="the ending">
        <p>The keeper never left the lighthouse. She wrote every letter herself and lit the lamp again once the last boat was home.</p>
      </DotVeil>
    </CardContent>
  </Card>
)
`,
  SecretValueDots: `import { SecretValue } from '@santi020k/lumen-react'

// Illustrative only: request the value from your server when the user reveals it.
const loadDemoCode = async () => 'demo-0000-0000'

export const Example = () => (
  <SecretValue autoHideAfter={30000} dots label="Recovery code" loadValue={loadDemoCode} maskLength={12} />
)
`,
  WorldMapAssemble: `import { WorldMap } from '@santi020k/lumen-react'
import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'

const Example = () => (
  <WorldMap animated="assemble" countries={lumenWorldMapCountries} label="Sample destinations"
    highlightedCountries={['CO', 'JP', 'PT']} />
)`,
  LoadMore: `'use client'

import { useEffect, useState } from 'react'
import { LoadMore } from '@santi020k/lumen-react'

const posts = Array.from({ length: 9 }, (_, index) => ({ id: index + 1, title: \`Post \${index + 1}\` }))

export function Example() {
  const [visibleCount, setVisibleCount] = useState(3)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!loading) return

    // Simulate loading the next page from this local sample.
    const timeout = window.setTimeout(() => {
      setVisibleCount(count => Math.min(count + 3, posts.length))
      setLoading(false)
    }, 600)

    return () => window.clearTimeout(timeout)
  }, [loading])

  return (
    <>
      <ul id="posts-feed">
        {posts.slice(0, visibleCount).map(post => <li key={post.id}>{post.title}</li>)}
      </ul>
      <LoadMore
        addedLabel={{ one: '{count} post added', other: '{count} posts added' }}
        hasMore={visibleCount < posts.length}
        loading={loading}
        onLoadMore={() => setLoading(true)}
        target="posts-feed"
      />
    </>
  )
}
`,
  RouteProgress: `'use client'

import { useState } from 'react'
import { Button, RouteProgress } from '@santi020k/lumen-react'

// Drive active from your router's pending navigation state.
export function Example() {
  const [loading, setLoading] = useState(false)

  return (
    <>
      <RouteProgress active={loading} id="demo-route-progress" label="Loading demo page" />
      <Button onClick={() => setLoading(current => !current)} variant="secondary">
        {loading ? 'Finish loading' : 'Start loading'}
      </Button>
    </>
  )
}
`,
  FormFieldVariants: `import { Field, Form, Grid, Input, Label, NativeSelect } from '@santi020k/lumen-react'

const variants = ['outline', 'filled', 'underline', 'quiet', 'soft', 'inset'] as const

export const Example = () => (
  <Grid columns="auto" gap="xl" minItemWidth="13rem">
    {variants.map(variant => (
      <Form aria-label={\`\${variant} fields\`} fieldVariant={variant} key={variant}>
        <Field>
          <Label htmlFor={\`\${variant}-name\`}>Name</Label>
          <Input defaultValue="Ada Lovelace" id={\`\${variant}-name\`} name="name" />
        </Field>
        <Field>
          <Label htmlFor={\`\${variant}-role\`}>Role</Label>
          <NativeSelect id={\`\${variant}-role\`} name="role" options={['Editor', 'Viewer', 'Owner']} />
        </Field>
      </Form>
    ))}
  </Grid>
)
`,
  FormLabelPlacement: `import { Field, Form, Input, Label, Textarea } from '@santi020k/lumen-react'

export const Example = () => (
  <>
    <Form aria-label="Labels inside the field" labelPlacement="inside">
      <Field><Label htmlFor="inside-name">Full name</Label><Input id="inside-name" name="name" /></Field>
      <Field><Label htmlFor="inside-notes">Delivery notes</Label><Textarea id="inside-notes" name="notes" /></Field>
    </Form>
    <Form aria-label="Labels beside the field" fieldVariant="filled" labelPlacement="start">
      <Field><Label htmlFor="start-name">Full name</Label><Input id="start-name" name="name" /></Field>
      <Field><Label htmlFor="start-email">Email</Label><Input id="start-email" name="email" type="email" /></Field>
    </Form>
  </>
)
`,
  RadioCardTile: `import { Grid, Icon, RadioCard, RadioGroup } from '@santi020k/lumen-react'

export const Example = () => (
  <RadioGroup>
    <legend>Who is this workspace for?</legend>
    <Grid columns="auto" minItemWidth="11rem">
      <RadioCard defaultChecked icon={<Icon decorative name="user" />} label="Personal" name="size" value="personal" variant="tile" />
      <RadioCard icon={<Icon decorative name="users" />} label="Team" name="size" value="team" variant="tile" />
      <RadioCard icon={<Icon decorative name="building" />} label="Company" name="size" value="company" variant="tile" />
    </Grid>
  </RadioGroup>
)
`,
  CheckboxCardChip: `import { CheckboxCard, CheckboxGroup } from '@santi020k/lumen-react'

const topics = ['Design', 'Engineering', 'Product', 'Research', 'Writing']

export const Example = () => (
  <CheckboxGroup legend="What do you want to read about?" orientation="horizontal">
    {topics.map(topic => (
      <CheckboxCard key={topic} label={topic} name="topics" value={topic.toLowerCase()} variant="chip" />
    ))}
  </CheckboxGroup>
)
`,
  FieldGroup: `import { Field, FieldGroup, Input, Label } from '@santi020k/lumen-react'

export const Example = () => (
  <FieldGroup legend="Card details">
    <Field>
      <Label htmlFor="card-number">Card number</Label>
      <Input autoComplete="cc-number" id="card-number" inputMode="numeric" name="number" />
    </Field>
    <Field span="half">
      <Label htmlFor="card-expiry">Expiry</Label>
      <Input autoComplete="cc-exp" id="card-expiry" inputMode="numeric" name="expiry" placeholder="MM / YY" />
    </Field>
    <Field span="half">
      <Label htmlFor="card-code">Code</Label>
      <Input autoComplete="cc-csc" id="card-code" inputMode="numeric" name="code" />
    </Field>
  </FieldGroup>
)
`,
  FormSection: `import { Field, Form, FormSection, Input, Label, Textarea } from '@santi020k/lumen-react'

export const Example = () => (
  <Form>
    <FormSection description="People see this on your public page." title="Profile">
      <Field><Label htmlFor="display-name">Display name</Label><Input id="display-name" name="name" /></Field>
      <Field><Label htmlFor="bio">Bio</Label><Textarea id="bio" name="bio" rows={3} /></Field>
    </FormSection>
    <FormSection description="We send receipts and security alerts here." title="Contact">
      <Field><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" /></Field>
    </FormSection>
  </Form>
)
`,
  FormActions: `import { Button, Field, Form, FormActions, Input, Label } from '@santi020k/lumen-react'
import { useState } from 'react'

export const Example = () => {
  const [dirty, setDirty] = useState(false)

  return (
    <Form onChange={() => setDirty(true)} onReset={() => setDirty(false)}>
      <Field><Label htmlFor="workspace">Workspace name</Label><Input id="workspace" name="workspace" /></Field>
      <FormActions status={dirty ? 'Unsaved changes' : ''}>
        <Button type="reset" variant="ghost">Discard</Button>
        <Button type="submit">Save changes</Button>
      </FormActions>
    </Form>
  )
}
`,
  ChoiceList: `import { ChoiceList, RadioCard } from '@santi020k/lumen-react'

export const Example = () => (
  <ChoiceList legend="Delivery">
    <RadioCard defaultChecked description="Arrives in 3 to 5 days." label="Standard" name="delivery" value="standard" />
    <RadioCard description="Arrives tomorrow before noon." label="Express" name="delivery" value="express" />
    <RadioCard description="Ready in two hours at the nearest shop." label="Pick up" name="delivery" value="pickup" />
  </ChoiceList>
)
`,
  SettingsRow: `import { Button, Card, NativeSelect, SectionHeader, Segmented, SettingsRow, Switch } from '@santi020k/lumen-react'

export const Example = () => (
  <Card>
    <SectionHeader description="Changes apply to this device." headingLevel={3} title="Preferences" />
    <SettingsRow description="Uses mobile data when Wi-Fi is unavailable." label="Sync over cellular">
      {control => <Switch {...control} />}
    </SettingsRow>
    <SettingsRow description="The view that opens when you launch the app." label="Start page">
      {control => <NativeSelect {...control} options={['Inbox', 'Today', 'Projects']} />}
    </SettingsRow>
    <SettingsRow description="Follow the system or pick a fixed theme." label="Appearance">
      {control => <Segmented {...control} defaultValue="System" name="appearance" options={['System', 'Light', 'Dark']} />}
    </SettingsRow>
    <SettingsRow description="Download a copy of your notes as Markdown." label="Export data">
      {control => <Button {...control} size="sm" variant="secondary">Export</Button>}
    </SettingsRow>
  </Card>
)
`,
  SidebarItem: `import { Icon, Sidebar, SidebarItem } from '@santi020k/lumen-react'

// On narrow screens, give the Sidebar collapse="sheet" and an id, and open it with a SidebarTrigger.
export const Example = () => (
  <Sidebar>
    <nav aria-label="Workspace">
      <SidebarItem badge={12} current description="Messages and mentions" href="/inbox" icon={<Icon name="inbox" />} label="Inbox" />
      <SidebarItem description="Active work" href="/projects" icon={<Icon name="folder" />} label="Projects" />
      <SidebarItem href="/settings" icon={<Icon name="settings" />} label="Settings" />
      <SidebarItem description="Ask an owner for access" disabled icon={<Icon name="credit-card" />} label="Billing" />
    </nav>
  </Sidebar>
)
`,
  SidebarTrigger: `import { AppHeader, Icon, Sidebar, SidebarItem, SidebarTrigger, Stack, Typography } from '@santi020k/lumen-react'

// Below 48rem the Sidebar is an off-canvas sheet; from 48rem it stays in the page flow and both triggers hide.
export const Example = () => (
  <Stack gap="related">
    <AppHeader leading={<SidebarTrigger target="app-nav" />}>
      <span>Inbox</span>
    </AppHeader>
    <Stack direction="horizontal" gap="related">
      <Sidebar aria-label="App" collapse="sheet" id="app-nav">
        <SidebarTrigger action="close" target="app-nav" />
        <nav aria-label="Workspace">
          <SidebarItem current href="/inbox" icon={<Icon name="inbox" />} label="Inbox" />
          <SidebarItem href="/projects" icon={<Icon name="folder" />} label="Projects" />
          <SidebarItem href="/settings" icon={<Icon name="settings" />} label="Settings" />
        </nav>
      </Sidebar>
      <Typography>
        <p>Below 48rem, the menu button opens the sidebar as a sheet. From 48rem, it stays beside the content.</p>
      </Typography>
    </Stack>
  </Stack>
)
`,
  SearchDialog: `'use client'

import { SearchDialog, SearchDialogTrigger } from '@santi020k/lumen-react'

// Illustrative only: query your search index or API, and pass signal to fetch so stale requests stop.
const pages = [
  { description: 'Modal content for a focused task.', href: '/docs/components/dialog', title: 'Dialog' },
  { description: 'Confirms a destructive action.', href: '/docs/components/alert-dialog', title: 'AlertDialog' },
  { description: 'A palette of actions people can filter.', href: '/docs/components/command', title: 'Command' },
  { description: 'Text entry that picks from a list.', href: '/docs/components/combobox', title: 'Combobox' },
  { description: 'A native search input for forms.', href: '/docs/components/search-field', title: 'SearchField' },
  { description: 'A side panel for secondary work.', href: '/docs/components/sheet', title: 'Sheet' }
]

// Defined outside the component, so the provider stays the same between renders.
const searchComponents = (query: string) => {
  const terms = query.toLowerCase()

  return pages.filter(page => \`\${page.title} \${page.description}\`.toLowerCase().includes(terms))
}

export const Example = () => (
  <>
    <SearchDialogTrigger fallbackHref="/docs/components" label="Search components" target="component-search" />
    <SearchDialog id="component-search" labels={{ title: 'Search components' }} search={searchComponents} />
  </>
)
`,
  SearchDialogTrigger: `'use client'

import { Icon, SearchDialog, SearchDialogTrigger, Stack } from '@santi020k/lumen-react'

// Illustrative only: query your own search index or API here.
const guides = [
  { href: '/guides/build-an-astro-starter', title: 'Build an Astro starter' },
  { href: '/guides/build-an-editorial-article', title: 'Build an editorial article' },
  { href: '/guides/ship-a-settings-screen', title: 'Ship a settings screen' }
]

const searchGuides = (query: string) =>
  guides.filter(guide => guide.title.toLowerCase().includes(query.toLowerCase()))

export const Example = () => (
  <>
    <Stack align="start" direction="horizontal" gap="related" wrap>
      <SearchDialogTrigger fallbackHref="/guides" target="guide-search" />
      <SearchDialogTrigger fallbackHref="/guides" target="guide-search">
        <Icon decorative name="search" size="sm" />
        Search guides
      </SearchDialogTrigger>
    </Stack>
    <SearchDialog id="guide-search" labels={{ title: 'Search guides' }} search={searchGuides} />
  </>
)
`,
  SectionHeader: `import { Button, SectionHeader } from '@santi020k/lumen-react'

export const Example = () => (
  <SectionHeader
    actions={<Button size="sm" variant="secondary">Invite</Button>}
    count={12}
    description="People who can view and edit this workspace."
    headingLevel={3}
    help="Guests can open shared files but cannot invite new members."
    helpLabel="How access works"
    title="Members"
  />
)
`,
  Banner: `import { Banner } from '@santi020k/lumen-react'

export function Example() {
  return <Banner sticky aria-label="Archive">You are reading an archived version.</Banner>
}`,
  SiteHeader: `import { ButtonLink, SiteHeader, Stack, ThemeToggle, Typography } from '@santi020k/lumen-react'

// Below 40rem the default header opens its links below the brand; collapse="sheet" opens them in a sheet.
export const Example = () => (
  <Stack gap="related">
    <SiteHeader
      actions={
        <>
          <ThemeToggle />
          <ButtonLink href="/start">Get started</ButtonLink>
        </>
      }
      brand={<a href="/">Acme</a>}
      navLabel="Example site"
      sticky={false}
    >
      <a aria-current="page" href="/docs">Docs</a>
      <a href="/components">Components</a>
      <a href="/pricing">Pricing</a>
    </SiteHeader>
    <SiteHeader
      actions={<ButtonLink href="/start">Get started</ButtonLink>}
      brand={<a href="/">Acme</a>}
      collapse="sheet"
      navLabel="Sheet example site"
      sticky={false}
    >
      <a href="/docs">Docs</a>
      <a href="/components">Components</a>
      <a href="/pricing">Pricing</a>
    </SiteHeader>
    <Typography>
      <p>Below 40rem, the first header opens its links below the brand. The second opens them in a sheet.</p>
    </Typography>
  </Stack>
)
`,
  SecretValue: `import { SecretValue, Stack } from '@santi020k/lumen-react'

// Illustrative only: request the value from your server when the user reveals it.
const loadDemoKey = () => new Promise<string>(resolve => {
  setTimeout(() => {
    resolve('demo_sk_0000_not_a_real_key')
  }, 600)
})

export const Example = () => (
  <Stack gap="related">
    <SecretValue autoHideAfter={30000} label="Sandbox API key" loadValue={loadDemoKey} />
    <SecretValue label="Demo door PIN" mask="••••" value="0000" />
  </Stack>
)
`,
  DataTableStates: `import { DataTable, type DataTableColumn, Stack } from '@santi020k/lumen-react'

const columns: DataTableColumn[] = [
  { header: 'Invoice', key: 'invoice', record: 'title' },
  { header: 'Customer', key: 'customer' },
  { header: 'Amount', key: 'amount', numeric: true, record: 'trailing' }
]

export const Example = () => (
  <Stack gap="related">
    <DataTable columns={columns} loading loadingLabel="Loading invoices" rows={[]} />
    <DataTable columns={columns} empty="No invoices match these filters." rows={[]} />
  </Stack>
)
`,
  InlineEdit: `'use client'

import { useState } from 'react'
import { InlineEdit, Stack } from '@santi020k/lumen-react'

// Illustrative only: send the change to your server and reject when the request fails.
const saveProject = async (field: string, value: string): Promise<void> => {
  const response = await fetch('/api/project', {
    body: JSON.stringify({ [field]: value }),
    headers: { 'Content-Type': 'application/json' },
    method: 'PATCH'
  })

  if (!response.ok) throw new Error('Could not save the project.')
}

export function Example() {
  const [projectName, setProjectName] = useState('Atlas')

  return (
    <Stack gap="group">
      <InlineEdit
        headingLevel={3}
        label="Project name"
        maxLength={80}
        name="projectName"
        onValueChange={(value, { name, previousValue }) => {
          setProjectName(value)
          saveProject(name, value).catch(() => {
            // Show the previous value again when the request fails.
            setProjectName(previousValue)
          })
        }}
        required
        value={projectName}
      />
      <InlineEdit label="Description" multiline name="description" placeholder="Add a short description" />
    </Stack>
  )
}
`,
  MessageActions: `'use client'

import { useState } from 'react'
import { MessageActions, Stack, StreamMessage } from '@santi020k/lumen-react'

const answer = 'Your release preview includes the updated documentation and focused regression checks.'
const draft = 'Checking the migration guide for renamed tokens'

export function Example() {
  const [feedback, setFeedback] = useState<'positive' | 'negative' | null>('positive')
  const [statusLabel, setStatusLabel] = useState('Response complete')

  return (
    <Stack gap="group">
      <StreamMessage
        actions={
          <MessageActions
            copyValue={answer}
            feedback={feedback}
            messageId="release-preview"
            onFeedback={({ value }) => {
              // Store the rating in your application, then show it.
              setFeedback(value)
            }}
            onRetry={() => {
              // Ask your application to regenerate the response.
              setStatusLabel('Retry requested')
            }}
            retry
          />
        }
        label="Assistant response"
        status="complete"
        statusLabel={statusLabel}
      >
        <p>{answer}</p>
      </StreamMessage>
      <StreamMessage
        actions={<MessageActions copyValue={draft} disabled messageId="migration-check" retry />}
        label="Assistant response"
        status="streaming"
        statusLabel="Writing a response"
      >
        <p>{draft}</p>
      </StreamMessage>
    </Stack>
  )
}
`,
  WorldMapRegions: `import type { CSSProperties } from 'react'
import { WorldMap } from '@santi020k/lumen-react'
import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'

const style: CSSProperties & { '--ui-world-map-highlight': string } = {
  '--ui-world-map-highlight': 'hsl(var(--accent))'
}

const Example = () => <WorldMap countries={lumenWorldMapCountries}
  label="Sample European destinations" highlightedCountries={['PT', 'ES', 'CH', 'DE', 'IT']}
  initialView="highlighted" variant="solid" animated={false} style={style} />`,
  WorldMapSolid: `import type { CSSProperties } from 'react'
import { WorldMap } from '@santi020k/lumen-react'
import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'

const style: CSSProperties & { '--ui-world-map-highlight': string } = {
  '--ui-world-map-highlight': 'hsl(var(--accent))'
}

const Example = () => (
  <WorldMap countries={lumenWorldMapCountries} label="Sample destinations with a solid map style"
    highlightedCountries={['CO', 'JP', 'PT']} variant="solid" animated={false}
    labels={{ CO: 'Colombia', JP: '日本', PT: 'Portugal' }} listLabel="Explore a country" style={style} />
)`,
  WorldMap: `import { WorldMap } from '@santi020k/lumen-react'
import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'

const Example = () => (
  <WorldMap countries={lumenWorldMapCountries} label="Sample destinations"
    highlightedCountries={['CO', 'JP', 'PT']} variant="dotted"
    markers={[{ id: 'bogota', label: 'Bogotá', latitude: 4.71, longitude: -74.07 }]} />
)`,
  Field: `import { Button, Field, Form, type FormSubmit, Input } from '@santi020k/lumen-react'

export const Example = ({ requestAccess }: { requestAccess: FormSubmit }) => (
  <Form submit={requestAccess}>
    <Field hint="We only use this for release notes." label="Email" name="email" required>
      <Input data-error-required="Add an email address." type="email" />
    </Field>
    <Button type="submit">Request access</Button>
  </Form>
)`,
  Form: `import { Button, ErrorSummary, Field, Form, type FormSubmit, Input } from '@santi020k/lumen-react'

export const Example = ({ saveWorkspace }: { saveWorkspace: FormSubmit }) => (
  <Form submit={saveWorkspace}>
    {({ pending }) => (
      <>
        <ErrorSummary />
        <Field label="Workspace name" name="name" required>
          <Input data-error-required="Enter a workspace name." />
        </Field>
        <Button loading={pending} type="submit">Save workspace</Button>
      </>
    )}
  </Form>
)`,
  NumberField: `import { NumberField } from '@santi020k/lumen-react'

<NumberField
  aria-label="Seats"
  min={1}
  max={10}
  defaultValue={3}
  stepper={{ decrement: 'Remove a seat', increment: 'Add a seat' }}
/>`,
  AmountField: `import { AmountField } from '@santi020k/lumen-react'

<AmountField name="amount" locale="es-CO" defaultValue="1234.50" aria-label="Amount COP" />`,
  AttachmentPreview: `import { AttachmentPreview, Button } from '@santi020k/lumen-react'

<AttachmentPreview src="/demo-media/coast-morning.webp" contentType="image/webp" alt="Waves breaking over dark rocks on a misty coastline at sunrise"
  caption="coast-morning.webp" actions={<Button type="button">Replace</Button>} />`,
  // React takes the Astro copied and error slots as copiedContent and errorContent props.
  CopyButton: `import { CopyButton, Icon, Stack, Typography } from '@santi020k/lumen-react'

export const Example = () => (
  <Stack align="start" gap="related">
    <Typography><p id="share-message">Join the Lumen workspace at https://lumen.santi020k.com</p></Typography>
    <Stack align="center" direction="horizontal" gap="sm">
      <CopyButton
        copiedContent={<><Icon name="check" decorative /> Copied</>}
        recoveryLabel="Select and copy the complete message"
        target="#share-message"
      >
        <Icon name="copy" decorative /> Copy message
      </CopyButton>
      <CopyButton
        copiedContent={<><Icon name="check" decorative /> Link copied</>}
        errorContent="Copy failed"
        recoveryLabel="Select and copy the link"
        toast
        value="https://lumen.santi020k.com"
        variant="default"
      >
        <Icon name="link" decorative /> Copy link
      </CopyButton>
    </Stack>
  </Stack>
)
`,
  DialogHeader: compoundDialogReactExample,
  DialogTitle: compoundDialogReactExample,
  DialogBody: compoundDialogReactExample,
  DialogFooter: compoundDialogReactExample,
  DialogClose: compoundDialogReactExample,
  DotTransition: `'use client'

import { useState } from 'react'
import { Button, DotTransition } from '@santi020k/lumen-react'

export function SaveMessage() {
  const [shared, setShared] = useState(false)

  return (
    <div>
      <DotTransition><p>{shared ? 'Project shared' : 'Project saved'}</p></DotTransition>
      <Button onClick={() => setShared(value => !value)} variant="outline">Change message</Button>
    </div>
  )
}`,
  DotMorph: `'use client'

import { useState } from 'react'
import { Button, DotMorph } from '@santi020k/lumen-react'

export function Example() {
  const [star, setStar] = useState(false)

  return (
    <>
      <DotMorph
        label={star ? 'Star' : 'Diamond'}
        path={star ? 'M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z' : 'M12 1 23 12 12 23 1 12Z'}
      />
      <Button onClick={() => setStar(current => !current)}>Change shape</Button>
    </>
  )
}`,
  DialogForm: `'use client'

import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
  ErrorSummary,
  Field,
  FieldError,
  Input,
  Label
} from '@santi020k/lumen-react'

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Illustrative only: a real app sends the values to its server.
async function renameProject(values: FormData) {
  await wait(800)

  return values.get('name') === 'taken'
    ? [{ controlId: 'project-name', message: 'That name is taken.', name: 'name' }]
    : undefined
}

export function Example() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Rename project</Button>
      <Dialog open={open} onOpenChange={setOpen} aria-labelledby="rename-title">
        <DialogForm failureMessage="The project was not renamed. Try again." submit={renameProject}>
          {({ errors, pending }) => {
            const error = errors.fields.find(item => item.name === 'name')?.message

            return (
              <>
                <DialogHeader><DialogTitle id="rename-title">Rename project</DialogTitle></DialogHeader>
                <DialogBody>
                  <ErrorSummary errors={errors} heading="Check these fields" id="rename-errors" />
                  <Field invalid={Boolean(error)}>
                    <Label htmlFor="project-name">Project name</Label>
                    <Input
                      aria-describedby="project-name-error"
                      aria-invalid={Boolean(error)}
                      id="project-name"
                      name="name"
                      required
                    />
                    <FieldError id="project-name-error" message={error} />
                  </Field>
                </DialogBody>
                <DialogFooter>
                  <DialogClose variant="outline">Cancel</DialogClose>
                  <Button type="submit" loading={pending}>Rename</Button>
                </DialogFooter>
              </>
            )
          }}
        </DialogForm>
      </Dialog>
    </>
  )
}
`,

  VirtualList: `'use client'

import { Button, VirtualList } from '@santi020k/lumen-react'

const records = Array.from({ length: 10000 }, (_, id) => ({ id, label: \`Record \${id + 1}\` }))

export function Example() {
  return (
    <VirtualList aria-label="Records" items={records} getKey={record => record.id}
      renderItem={record => <Button variant="ghost">{record.label}</Button>}
      itemSize={44} overscan={4} style={{ height: '12rem' }} />
  )
}`,

  AlertDialog: `'use client'

import { useState } from 'react'
import { AlertDialog, Button } from '@santi020k/lumen-react'

export function Example() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>Preview confirmation</Button>
      <AlertDialog open={open} onOpenChange={setOpen} aria-labelledby="confirm-title" aria-describedby="confirm-description">
        <h2 id="confirm-title">Delete this project?</h2>
        <p id="confirm-description">This example only demonstrates confirmation. No project is deleted.</p>
        <Button onClick={() => setOpen(false)} variant="secondary">Cancel</Button>
        <Button onClick={() => setOpen(false)} variant="destructive">Confirm preview</Button>
      </AlertDialog>
    </>
  )
}
`,
  ContextMenu: `'use client'

import { Button, ContextMenu, useContextMenu } from '@santi020k/lumen-react'

export function Example() {
  const menu = useContextMenu()

  return (
    <>
      <Button {...menu.triggerProps} variant="outline">Right-click or press Shift+F10 for project actions</Button>
      <ContextMenu {...menu.menuProps} aria-label="Project actions">
        <Button role="menuitem" onClick={menu.close} variant="ghost">Duplicate preview</Button>
        <Button role="menuitem" onClick={menu.close} variant="ghost">Close menu</Button>
      </ContextMenu>
    </>
  )
}
`,
  Drawer: `'use client'

import { Button, Checkbox, Drawer, Label, useDialog } from '@santi020k/lumen-react'

export function Example() {
  const drawer = useDialog()

  return (
    <>
      <Button {...drawer.triggerProps} variant="outline">Open filters</Button>
      <Drawer {...drawer.dialogProps} aria-labelledby="filters-title">
        <h2 id="filters-title">Filters</h2>
        <Label><Checkbox name="stable" /> Stable packages only</Label>
        <Button {...drawer.closeProps} variant="secondary">Close</Button>
      </Drawer>
    </>
  )
}
`,
  Sheet: `'use client'

import { Button, Sheet, useDialog } from '@santi020k/lumen-react'

export function Example() {
  const sheet = useDialog()

  return (
    <>
      <Button {...sheet.triggerProps} variant="outline">Open details</Button>
      <Sheet {...sheet.dialogProps} aria-labelledby="details-title">
        <h2 id="details-title">Deployment details</h2>
        <p>Illustrative build details for the preview.</p>
        <Button {...sheet.closeProps} variant="secondary">Close</Button>
      </Sheet>
    </>
  )
}
`,

  AnimatedPortrait: `import { AnimatedPortrait, Image } from '@santi020k/lumen-react'

export const Example = () => (
  <AnimatedPortrait>
    <Image alt="Portrait of a smiling man with short grey-flecked hair and a trimmed beard" src="/demo-media/portrait-beard.webp" width={800} height={800} />
  </AnimatedPortrait>
)
`,
  ButtonLink: `import { ButtonLink, Icon, Stack } from '@santi020k/lumen-react'

export const Example = () => (
  <Stack direction="horizontal" gap="sm" wrap>
    <ButtonLink href="https://santi020k.com" target="_blank" rel="noopener noreferrer">
      Visit Santiago <Icon decorative name="arrow-up-right" />
    </ButtonLink>
    <ButtonLink href="/docs" variant="outline">
      Read the docs
    </ButtonLink>
    <ButtonLink aria-label="Santiago's website" href="https://santi020k.com" shape="icon" variant="secondary" target="_blank" rel="noopener noreferrer">
      <Icon decorative name="globe" />
    </ButtonLink>
  </Stack>
)
`,
  Combobox: `import { Combobox, Stack } from '@santi020k/lumen-react'

const countries = [
  { label: 'Colombia', value: 'co' },
  { label: 'Japan', value: 'jp' },
  { label: 'Peru', value: 'pe' }
]

export const Example = () => (
  <Stack gap="related">
    <Combobox label="Framework" list="framework-options" options={['Astro', 'React', 'Web Components']} placeholder="Search frameworks" />
    <Combobox
      clearLabel="Clear country"
      defaultValue="co"
      emptyMessage="No countries match"
      label="Country"
      list="country-options"
      mode="select"
      name="country"
      options={countries}
    />
  </Stack>
)
`,
  CoverImage: `import { CoverImage, Grid, Image } from '@santi020k/lumen-react'

export const Example = () => (
  <Grid minItemWidth="14rem">
    <CoverImage>
      <Image alt="A mountain lake at dusk" src="/demo-media/lake-dusk.webp" width={1440} height={960} />
    </CoverImage>
    <CoverImage hover showBottomGradient>
      <Image alt="Waves breaking over dark rocks on a misty coastline at sunrise" src="/demo-media/coast-morning.webp" width={1440} height={960} />
    </CoverImage>
  </Grid>
)
`,
  Dialog: `'use client'

import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Label
} from '@santi020k/lumen-react'

export function Example() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit profile</Button>
      <Dialog open={open} onOpenChange={setOpen} aria-labelledby="profile-title">
        <DialogHeader>
          <DialogTitle id="profile-title">Edit profile</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Field>
            <Label htmlFor="profile-name">Display name</Label>
            <Input id="profile-name" name="displayName" defaultValue="Santiago" />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="secondary">Close preview</DialogClose>
        </DialogFooter>
      </Dialog>
    </>
  )
}
`,
  RevealGroup: `import { Card, RevealGroup } from '@santi020k/lumen-react'

export const Example = () => (
  <RevealGroup animation="slide-up" stagger={90}>
    <Card><strong>Plan</strong><p>Start with semantic structure.</p></Card>
    <Card><strong>Build</strong><p>Compose accessible primitives.</p></Card>
    <Card><strong>Ship</strong><p>Keep motion consistent.</p></Card>
  </RevealGroup>
)
`,
  ScrollReveal: `import { Card, ScrollReveal } from '@santi020k/lumen-react'

export const Example = () => (
  <ScrollReveal animation="slide-up" duration="slow" threshold={0.2}>
    <Card>
      <strong>Progressive by default</strong>
      <p>Content remains readable when motion is reduced.</p>
    </Card>
  </ScrollReveal>
)
`,
  Toggle: `'use client'

import { useState } from 'react'
import { Stack, Toggle } from '@santi020k/lumen-react'

export function Example() {
  const [pinned, setPinned] = useState(false)

  return (
    <Stack direction="horizontal" gap="sm" wrap>
      <Toggle>Pin project</Toggle>
      <Toggle defaultPressed>Starred</Toggle>
      <Toggle pressed={pinned} onPressedChange={setPinned}>Pin to workspace</Toggle>
      <Toggle disabled>Archived (disabled)</Toggle>
    </Stack>
  )
}
`,
  ThemeToggle: `'use client'

import { ThemeToggle, useThemeToggle } from '@santi020k/lumen-react'

export function Example() {
  const { toggleTheme } = useThemeToggle()

  return <ThemeToggle onClick={toggleTheme} />
}
`,
  Toast: `'use client'

import { Button, ToastProvider, useToast } from '@santi020k/lumen-react'

function SaveButton() {
  const toast = useToast()

  return (
    <Button onClick={() => toast.create({ title: 'Preview saved', description: 'Example feedback; no data is persisted.', variant: 'success' })}>
      Show success toast
    </Button>
  )
}

export const Example = () => (
  <ToastProvider placement="bottom-right" maxCount={5}>
    <SaveButton />
  </ToastProvider>
)
`,

  ImageComparison: `import { Image, ImageComparison } from '@santi020k/lumen-react'

export const Example = () => (
  <ImageComparison
    label="Compare the landscape treatment"
    beforeLabel="Original"
    afterLabel="Color adjusted"
    ratio={1.5}
    defaultValue={50}
    before={<Image alt="A muted, low-contrast view of a mountain lake at dusk" src="/demo-media/lake-dusk-muted.webp" width={1440} height={960} />}
    after={<Image alt="The same mountain lake with warmer light and deeper color" src="/demo-media/lake-dusk.webp" width={1440} height={960} />}
  />
)
`,
  Code: `import { Code } from '@santi020k/lumen-react'

const themeExample = \`
  const theme = "lumen";
  const accent = "hsl(var(--accent))";
\`

export const Example = () => (
  <Code code={themeExample} copy label="theme.ts" language="ts" variant="block" />
)
`,
  ErrorState: `import { Button, ButtonLink, ErrorState, Stack } from '@santi020k/lumen-react'

export const Example = () => (
  <Stack gap="section">
    <ErrorState
      actions={(
        <>
          <Button size="sm">Try again</Button>
          <ButtonLink href="/docs" variant="secondary">Open help</ButtonLink>
        </>
      )}
      description="Check your connection and try again. Your existing projects are unchanged."
      id="projects-error"
      reference="REQ-4F82"
      title="Could not load projects"
    />
    <ErrorState homeHref="/docs" homeLabel="Go to the docs" kind="not-found" />
  </Stack>
)
`,
  SiteFooter: `import { SiteFooter, SiteFooterGroup } from '@santi020k/lumen-react'

const productLinks = [
  { href: '/docs', label: 'Docs' },
  { href: '/docs', label: 'Changelog' }
]

const companyLinks = [
  { href: '/docs', label: 'About' },
  { href: '/docs', label: 'Contact' }
]

export const Example = () => (
  <SiteFooter
    brand={(
      <>
        <a href="/docs">Acme</a>
        <p>Tools for small teams that ship every day.</p>
      </>
    )}
    colophon={<p>© 2026 Acme. Built with <a href="https://lumen.santi020k.com">Lumen</a>.</p>}
    legal={(
      <>
        <a href="/docs">Privacy</a>
        <a href="/docs">Terms</a>
      </>
    )}
    navLabel="Example footer"
  >
    <SiteFooterGroup links={productLinks} title="Product" />
    <SiteFooterGroup links={companyLinks} title="Company" />
  </SiteFooter>
)
`,
  SiteFooterGroup: `import { SiteFooter, SiteFooterGroup } from '@santi020k/lumen-react'

const resourceLinks = [
  { href: '/docs', label: 'Guides' },
  { href: '/docs', label: 'Components' },
  { href: '/docs', label: 'Changelog' }
]

export const Example = () => (
  <SiteFooter navLabel="Footer group example">
    <SiteFooterGroup links={resourceLinks} title="Resources" />
    <SiteFooterGroup title="Community">
      <li><a href="https://github.com/santi020k/lumen">GitHub</a></li>
      <li><a href="/docs">Contributing</a></li>
    </SiteFooterGroup>
  </SiteFooter>
)
`,
  Image: `import { Image } from '@santi020k/lumen-react'

export const Example = () => (
  <Image
    alt="Lumen UI logo"
    height={80}
    src="/logo.svg"
    width={268}
  />
)
`
}

const compoundDialogElementsExample = `${elementsHeader}

<button type="button" data-ui-dialog-trigger="record-dialog">Edit record</button>
<lumen-dialog id="record-dialog" aria-labelledby="record-title">
  <lumen-dialog-header><lumen-dialog-title><h2 id="record-title">Edit record</h2></lumen-dialog-title></lumen-dialog-header>
  <lumen-dialog-body><label>Name <input name="name"></label></lumen-dialog-body>
  <lumen-dialog-footer><lumen-dialog-close><button type="button">Close preview</button></lumen-dialog-close></lumen-dialog-footer>
</lumen-dialog>
`

const compoundDescriptionsElementsExample = `${elementsHeader}

<lumen-descriptions role="group" aria-label="Record details">
  <lumen-description-item>
    <lumen-description-term id="record-status">Status</lumen-description-term>
    <lumen-description-detail aria-labelledby="record-status"><lumen-badge variant="success">Active</lumen-badge></lumen-description-detail>
  </lumen-description-item>
  <lumen-description-item>
    <lumen-description-term id="record-link">Related record</lumen-description-term>
    <lumen-description-detail aria-labelledby="record-link"><a href="/docs/components/descriptions">View record details</a></lumen-description-detail>
  </lumen-description-item>
</lumen-descriptions>
`

const elementsOverrides: Record<string, string> = {
  Thread: `${elementsHeader}
<div style="position: relative; display: flex; align-items: center; justify-content: space-between">
  <lumen-button id="add">Add</lumen-button>
  <lumen-thread from="add" to="cart" variant="dotted"></lumen-thread>
  <lumen-badge id="cart" role="status">Cart 0</lumen-badge>
</div>
<script type="module">
  const cart = document.getElementById('cart')
  let count = 0
  document.getElementById('add').addEventListener('click', () => {
    count += 1
    cart.textContent = 'Cart ' + count
  })
</script>`,
  VoiceRecorder: `${elementsHeader}

<form method="post" action="/messages" enctype="multipart/form-data">
  <lumen-field label="Message">
    <lumen-textarea name="message"></lumen-textarea>
  </lumen-field>
  <lumen-voice-recorder label="Voice note" name="voice" max-seconds="60"></lumen-voice-recorder>
  <lumen-button type="submit">Send</lumen-button>
</form>
`,
  SiteFooter: `${elementsHeader}

<lumen-site-footer nav-label="Example footer">
  <div data-slot="site-footer-brand">
    <a href="/docs">Acme</a>
    <p>Tools for small teams that ship every day.</p>
  </div>
  <lumen-site-footer-group heading="Product">
    <ul>
      <li><a href="/docs">Docs</a></li>
      <li><a href="/docs">Changelog</a></li>
    </ul>
  </lumen-site-footer-group>
  <lumen-site-footer-group heading="Company">
    <ul>
      <li><a href="/docs">About</a></li>
      <li><a href="/docs">Contact</a></li>
    </ul>
  </lumen-site-footer-group>
  <p data-slot="site-footer-colophon">© 2026 Acme. Built with <a href="https://lumen.santi020k.com">Lumen</a>.</p>
  <div data-slot="site-footer-legal">
    <a href="/docs">Privacy</a>
    <a href="/docs">Terms</a>
  </div>
</lumen-site-footer>
`,
  // lumen-site-footer-group generates the heading from its heading attribute and adopts the list.
  SiteFooterGroup: `${elementsHeader}

<lumen-site-footer nav-label="Footer group example">
  <lumen-site-footer-group heading="Resources">
    <ul>
      <li><a href="/docs">Guides</a></li>
      <li><a href="/docs">Components</a></li>
      <li><a href="/docs">Changelog</a></li>
    </ul>
  </lumen-site-footer-group>
  <lumen-site-footer-group heading="Community">
    <a href="https://github.com/santi020k/lumen">GitHub</a>
    <a href="/docs">Contributing</a>
  </lumen-site-footer-group>
</lumen-site-footer>
`,
  // Elements authors the header parts, so the actions slot and the body need their data-slot wrappers.
  WorkspacePanel: `${elementsHeader}

<lumen-workspace-panel padded>
  <div data-slot="workspace-panel-header">
    <div data-slot="workspace-panel-heading">
      <h3 data-slot="workspace-panel-title">Usage</h3>
      <p data-slot="workspace-panel-description">Requests and errors across every project in the last 30 days.</p>
    </div>
    <div data-slot="workspace-panel-actions">
      <lumen-button size="sm" variant="secondary">Export</lumen-button>
    </div>
  </div>
  <div data-slot="workspace-panel-body">
    <lumen-grid gap="md" style="--ui-grid-min: 12rem">
      <lumen-stat>
        <lumen-stat-label>Requests</lumen-stat-label>
        <lumen-stat-value>1,284</lumen-stat-value>
        <lumen-stat-description>Illustrative data</lumen-stat-description>
      </lumen-stat>
      <lumen-stat>
        <lumen-stat-label>Errors</lumen-stat-label>
        <lumen-stat-value>12</lumen-stat-value>
        <lumen-stat-description>Illustrative data</lumen-stat-description>
      </lumen-stat>
    </lumen-grid>
  </div>
</lumen-workspace-panel>
`,
  ReorderableList: `${elementsHeader}

<lumen-reorderable-list label="Gallery order" move-buttons>
  <div data-slot="reorderable-list-item" data-value="cover" data-label="Cover photo">Cover photo</div>
  <div data-slot="reorderable-list-item" data-value="harbor" data-label="Harbor at dawn">Harbor at dawn</div>
  <div data-slot="reorderable-list-item" data-value="market" data-label="Market street">Market street</div>
  <div data-slot="reorderable-list-item" data-value="summit" data-label="Summit trail">Summit trail</div>
</lumen-reorderable-list>
`,
  SelectionBar: `${elementsHeader}

<lumen-button id="select-photos">Select four photos</lumen-button>
<lumen-selection-bar
  clear-on-escape
  count="0"
  id="photo-selection"
  label-one="{count} photo selected"
  label-other="{count} photos selected"
>
  <lumen-button id="finish-selection" variant="outline">Done selecting</lumen-button>
</lumen-selection-bar>

<script type="module">
  const bar = document.getElementById('photo-selection')
  const clearSelection = () => bar?.setAttribute('count', '0')

  document.getElementById('select-photos')?.addEventListener('click', () => {
    bar?.setAttribute('count', '4')
  })
  document.getElementById('finish-selection')?.addEventListener('click', clearSelection)
  bar?.addEventListener('ui:selection-clear', clearSelection)
</script>
`,
  DotSurface: `${elementsHeader}

<lumen-dot-surface id="new-card" label="Adding your card" status="pending">
  <lumen-card>Lumen Pay •••• 4821</lumen-card>
</lumen-dot-surface>
<span aria-hidden="true" id="card-status">Adding your card</span>
<lumen-button id="finish-card">Finish</lumen-button>

<script type="module">
  const surface = document.getElementById('new-card')

  // Set the status from your own request instead of this button.
  document.getElementById('finish-card')?.addEventListener('click', () => {
    surface?.setAttribute('label', 'Card added')
    surface?.setAttribute('status', 'ready')
    document.getElementById('card-status').textContent = 'Card added'
  })
</script>
`,
  DotProgress: `${elementsHeader}

<lumen-dot-progress
  id="trip-savings"
  label="Trip savings"
  max="1000"
  pending="80"
  value="620"
  value-label="€620 of €1,000, €80 on the way"
></lumen-dot-progress>
<span aria-hidden="true" id="saved">€620 of €1,000, €80 on the way</span>
<lumen-button id="confirm-savings">Confirm €80</lumen-button>

<script type="module">
  const savings = document.getElementById('trip-savings')

  // Update the amounts from your own data instead of this button.
  document.getElementById('confirm-savings')?.addEventListener('click', () => {
    savings?.setAttribute('pending', '0')
    savings?.setAttribute('value', '700')
    savings?.setAttribute('value-label', '€700 of €1,000')
    document.getElementById('saved').textContent = '€700 of €1,000'
  })
</script>
`,
  DotGlobe: `${elementsHeader}

<lumen-dot-globe id="trips" label="Trips so far and next"></lumen-dot-globe>
<lumen-button id="show-japan">Japan</lumen-button>

<script type="module">
  const trips = document.getElementById('trips')

  trips.routes = [
    { from: 'CO', to: 'ES', status: 'done' },
    { from: 'CO', to: 'PE', status: 'done' },
    { from: 'ES', to: 'MA', status: 'done' },
    { from: 'CO', to: 'JP', status: 'planned' },
    { from: 'JP', to: 'AU', status: 'planned' }
  ]

  document.getElementById('show-japan')?.addEventListener('click', () => {
    trips.selected = 'CO-JP'
  })
</script>
`,
  DotFlow: `${elementsHeader}

<lumen-dot-flow from-label="Money in" id="july-budget" label="Budget for July" to-label="Money out"></lumen-dot-flow>

<script type="module">
  const budget = document.getElementById('july-budget')

  budget.from = [
    { label: 'Salary', value: 3200, valueLabel: '€3,200' },
    { label: 'Freelance', value: 900, valueLabel: '€900' }
  ]
  budget.to = [
    { label: 'Rent', value: 1400, valueLabel: '€1,400' },
    { label: 'Savings', value: 1000, valueLabel: '€1,000' },
    { label: 'Travel', status: 'pending', value: 800, valueLabel: '€800' },
    { label: 'Food', value: 650, valueLabel: '€650' },
    { label: 'Other', value: 250, valueLabel: '€250' }
  ]
</script>
`,
  DotChart: `${elementsRegistration(['DotChart', 'Button'])}

<lumen-dot-chart color-by="reply" group-by="city" id="replies" label="Replies to the invitation"></lumen-dot-chart>
<lumen-button id="group-by-reply">By reply</lumen-button>

<script type="module">
  const chart = document.getElementById('replies')

  chart.data = [
    { city: 'Bogotá', label: 'Ana', reply: 'Yes' },
    { city: 'Bogotá', label: 'Luis', reply: 'No' },
    { city: 'Bogotá', label: 'Sofía', pending: true, reply: 'Yes' },
    { city: 'Medellín', label: 'Marco', reply: 'Yes' },
    { city: 'Medellín', label: 'Emma', reply: 'Maybe' },
    { city: 'Cali', label: 'Lucía', reply: 'Yes' }
  ]

  document.getElementById('group-by-reply')?.addEventListener('click', () => {
    chart.setAttribute('group-by', 'reply')
  })
</script>
`,
  DotVeil: `${elementsHeader}

<!-- The page contains the covered text. Use lumen-secret-value for a value that must not be in the page. -->
<lumen-dot-veil label="the ending">
  <p>The keeper never left the lighthouse. She wrote every letter herself and lit the lamp again once the last boat was home.</p>
</lumen-dot-veil>
`,
  LoadMore: `${elementsHeader}

<ul id="posts-feed"><li>Post 1</li><li>Post 2</li><li>Post 3</li></ul>
<lumen-load-more
  added-label-one="{count} post added"
  added-label-other="{count} posts added"
  id="more-posts"
  target="posts-feed"
></lumen-load-more>

<script type="module">
  const root = document.getElementById('more-posts')
  const feed = document.getElementById('posts-feed')

  root?.addEventListener('ui:load-more', () => {
    if (!feed) {
      root.removeAttribute('loading')
      root.setAttribute('error', 'The feed is unavailable.')
      return
    }

    // Simulate loading the next page from this local sample.
    window.setTimeout(() => {
      for (let index = 0; index < 3; index += 1) {
        const item = document.createElement('li')
        item.textContent = \`Post \${feed.children.length + 1}\`
        feed.append(item)
      }
      if (feed.children.length >= 9) root.setAttribute('has-more', 'false')
      root.removeAttribute('loading')
    }, 600)
  })
</script>
`,
  PhoneInput: `${elementsHeader}

<lumen-field>
  <lumen-label for="contact-phone">Phone number</lumen-label>
  <lumen-phone-input
    country="CO"
    input-id="contact-phone"
    locale="en-US"
    name="phone"
    placeholder="601 5550123"
    required
    visual-size="default"
  ></lumen-phone-input>
</lumen-field>
`,
  FormFieldVariants: `${elementsHeader}

<lumen-grid columns="auto" gap="xl" style="--ui-grid-min: 13rem">
  <form data-ui-form aria-label="Outline fields" data-ui-field-variant="outline">
    <lumen-field>
      <lumen-label id="outline-name-label">Name</lumen-label>
      <lumen-input aria-labelledby="outline-name-label" id="outline-name" name="name" value="Ada Lovelace"></lumen-input>
    </lumen-field>
  </form>
  <form data-ui-form aria-label="Filled fields" data-ui-field-variant="filled">
    <lumen-field>
      <lumen-label id="filled-name-label">Name</lumen-label>
      <lumen-input aria-labelledby="filled-name-label" id="filled-name" name="name" value="Ada Lovelace"></lumen-input>
    </lumen-field>
  </form>
  <form data-ui-form aria-label="Underlined fields" data-ui-field-variant="underline">
    <lumen-field>
      <lumen-label id="underline-name-label">Name</lumen-label>
      <lumen-input aria-labelledby="underline-name-label" id="underline-name" name="name" value="Ada Lovelace"></lumen-input>
    </lumen-field>
  </form>
  <form data-ui-form aria-label="Quiet fields" data-ui-field-variant="quiet">
    <lumen-field>
      <lumen-label id="quiet-name-label">Name</lumen-label>
      <lumen-input aria-labelledby="quiet-name-label" id="quiet-name" name="name" value="Ada Lovelace"></lumen-input>
    </lumen-field>
  </form>
  <form data-ui-form aria-label="Soft fields" data-ui-field-variant="soft">
    <lumen-field>
      <lumen-label id="soft-name-label">Name</lumen-label>
      <lumen-input aria-labelledby="soft-name-label" id="soft-name" name="name" value="Ada Lovelace"></lumen-input>
    </lumen-field>
  </form>
  <form data-ui-form aria-label="Inset fields" data-ui-field-variant="inset">
    <lumen-field>
      <lumen-label id="inset-name-label">Name</lumen-label>
      <lumen-input aria-labelledby="inset-name-label" id="inset-name" name="name" value="Ada Lovelace"></lumen-input>
    </lumen-field>
  </form>
</lumen-grid>
`,
  FormLabelPlacement: `${elementsHeader}

<form data-ui-form aria-label="Labels inside the field" data-ui-label-placement="inside">
  <lumen-field>
    <lumen-label id="inside-name-label">Full name</lumen-label>
    <lumen-input aria-labelledby="inside-name-label" id="inside-name" name="name"></lumen-input>
  </lumen-field>
</form>
<form data-ui-form aria-label="Labels beside the field" data-ui-field-variant="filled" data-ui-label-placement="start">
  <lumen-field>
    <lumen-label id="start-name-label">Full name</lumen-label>
    <lumen-input aria-labelledby="start-name-label" id="start-name" name="name"></lumen-input>
  </lumen-field>
</form>
`,
  RadioCardTile: `${elementsHeader}

<fieldset class="ui-radio-group">
  <legend>Who is this workspace for?</legend>
  <lumen-grid columns="auto" style="--ui-grid-min: 11rem">
    <lumen-radio-card variant="tile">
      <label>
        <input checked name="size" type="radio" value="personal">
        <span aria-hidden="true" data-slot="selection-card-icon"><lumen-icon decorative name="user"></lumen-icon></span>
        <span data-slot="selection-card-content"><span data-slot="selection-card-label">Personal</span></span>
      </label>
    </lumen-radio-card>
    <lumen-radio-card variant="tile">
      <label>
        <input name="size" type="radio" value="team">
        <span aria-hidden="true" data-slot="selection-card-icon"><lumen-icon decorative name="users"></lumen-icon></span>
        <span data-slot="selection-card-content"><span data-slot="selection-card-label">Team</span></span>
      </label>
    </lumen-radio-card>
    <lumen-radio-card variant="tile">
      <label>
        <input name="size" type="radio" value="company">
        <span aria-hidden="true" data-slot="selection-card-icon"><lumen-icon decorative name="building"></lumen-icon></span>
        <span data-slot="selection-card-content"><span data-slot="selection-card-label">Company</span></span>
      </label>
    </lumen-radio-card>
  </lumen-grid>
</fieldset>
`,
  CheckboxCardChip: `${elementsHeader}

<lumen-checkbox-group aria-label="What do you want to read about?" orientation="horizontal">
    <lumen-checkbox-card variant="chip">
      <label>
        <input checked name="topics" type="checkbox" value="design">
        <span data-slot="selection-card-content"><span data-slot="selection-card-label">Design</span></span>
      </label>
    </lumen-checkbox-card>
    <lumen-checkbox-card variant="chip">
      <label>
        <input name="topics" type="checkbox" value="engineering">
        <span data-slot="selection-card-content"><span data-slot="selection-card-label">Engineering</span></span>
      </label>
    </lumen-checkbox-card>
    <lumen-checkbox-card variant="chip">
      <label>
        <input name="topics" type="checkbox" value="product">
        <span data-slot="selection-card-content"><span data-slot="selection-card-label">Product</span></span>
      </label>
    </lumen-checkbox-card>
</lumen-checkbox-group>
`,
  FieldGroup: `${elementsHeader}

<lumen-field-group aria-labelledby="card-legend">
  <div data-slot="field-group-legend" id="card-legend">Card details</div>
  <div data-slot="field-group-fields">
    <lumen-field>
      <lumen-label id="card-number-label">Card number</lumen-label>
      <lumen-input aria-labelledby="card-number-label" autocomplete="cc-number" id="card-number" inputmode="numeric" name="number"></lumen-input>
    </lumen-field>
    <lumen-field data-ui-field-span="half">
      <lumen-label id="card-expiry-label">Expiry</lumen-label>
      <lumen-input aria-labelledby="card-expiry-label" autocomplete="cc-exp" id="card-expiry" name="expiry" placeholder="MM / YY"></lumen-input>
    </lumen-field>
    <lumen-field data-ui-field-span="half">
      <lumen-label id="card-code-label">Code</lumen-label>
      <lumen-input aria-labelledby="card-code-label" autocomplete="cc-csc" id="card-code" name="code"></lumen-input>
    </lumen-field>
  </div>
</lumen-field-group>
`,
  FormSection: `${elementsHeader}

<lumen-form-section aria-labelledby="profile-title">
  <div data-slot="form-section-header">
    <h2 data-slot="form-section-title" id="profile-title">Profile</h2>
    <p data-slot="form-section-description">People see this on your public page.</p>
  </div>
  <div data-slot="form-section-fields">
    <lumen-field>
      <lumen-label id="display-name-label">Display name</lumen-label>
      <lumen-input aria-labelledby="display-name-label" id="display-name" name="name"></lumen-input>
    </lumen-field>
  </div>
</lumen-form-section>
`,
  FormActions: `${elementsHeader}

<lumen-form-actions>
  <p data-slot="form-actions-status" role="status">Unsaved changes</p>
  <lumen-button type="reset" variant="ghost">Discard</lumen-button>
  <lumen-button type="submit">Save changes</lumen-button>
</lumen-form-actions>
`,
  ChoiceList: `${elementsHeader}

<lumen-choice-list aria-labelledby="delivery-legend">
  <div data-slot="choice-list-legend" id="delivery-legend">Delivery</div>
  <div data-slot="choice-list-items">
    <lumen-radio-card>
      <label>
        <input checked name="delivery" type="radio" value="standard">
        <span data-slot="selection-card-content">
          <span data-slot="selection-card-label">Standard</span>
          <span data-slot="selection-card-description">Arrives in 3 to 5 days.</span>
        </span>
      </label>
    </lumen-radio-card>
    <lumen-radio-card>
      <label>
        <input name="delivery" type="radio" value="express">
        <span data-slot="selection-card-content">
          <span data-slot="selection-card-label">Express</span>
          <span data-slot="selection-card-description">Arrives tomorrow before noon.</span>
        </span>
      </label>
    </lumen-radio-card>
  </div>
</lumen-choice-list>
`,
  SettingsRow: `${elementsHeader}

<lumen-card>
  <lumen-settings-row>
    <div data-slot="settings-row-content">
      <label data-slot="settings-row-label" for="sync-cellular" id="sync-cellular-label">Sync over cellular</label>
      <p data-slot="settings-row-description" id="sync-cellular-description">Uses mobile data when Wi-Fi is unavailable.</p>
    </div>
    <div data-slot="settings-row-control">
      <lumen-switch aria-describedby="sync-cellular-description" id="sync-cellular"></lumen-switch>
    </div>
  </lumen-settings-row>
  <lumen-settings-row>
    <div data-slot="settings-row-content">
      <span data-slot="settings-row-label" id="appearance-label">Appearance</span>
      <p data-slot="settings-row-description" id="appearance-description">Follow the system or pick a fixed theme.</p>
    </div>
    <div data-slot="settings-row-control">
      <lumen-segmented aria-describedby="appearance-description" aria-labelledby="appearance-label">
        <label class="ui-segmented__option"><input checked class="ui-segmented__input" name="appearance" type="radio" value="system"><span class="ui-segmented__label">System</span></label>
        <label class="ui-segmented__option"><input class="ui-segmented__input" name="appearance" type="radio" value="light"><span class="ui-segmented__label">Light</span></label>
        <label class="ui-segmented__option"><input class="ui-segmented__input" name="appearance" type="radio" value="dark"><span class="ui-segmented__label">Dark</span></label>
      </lumen-segmented>
    </div>
  </lumen-settings-row>
</lumen-card>
`,
  SidebarItem: `${elementsHeader}

<lumen-sidebar>
  <nav aria-label="Workspace">
    <lumen-sidebar-item current>
      <a data-slot="sidebar-item-link" href="/inbox">
        <span aria-hidden="true" data-slot="sidebar-item-icon"><lumen-icon name="inbox"></lumen-icon></span>
        <span data-slot="sidebar-item-text">
          <span data-slot="sidebar-item-label">Inbox</span>
          <span data-slot="sidebar-item-description">Messages and mentions</span>
        </span>
        <span data-slot="sidebar-item-badge"><span class="ui-sr-only"> (</span>12<span class="ui-sr-only">)</span></span>
      </a>
    </lumen-sidebar-item>
    <lumen-sidebar-item disabled>
      <a data-slot="sidebar-item-link" href="/billing">
        <span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Billing</span></span>
      </a>
    </lumen-sidebar-item>
  </nav>
</lumen-sidebar>
`,
  SidebarTrigger: `${elementsHeader}

<lumen-app-header>
  <div data-slot="app-header-leading">
    <lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger>
  </div>
  <span>Inbox</span>
</lumen-app-header>

<lumen-sidebar collapse="sheet" id="app-nav">
  <lumen-sidebar-trigger target="app-nav" action="close"></lumen-sidebar-trigger>
  <nav aria-label="Workspace">
    <lumen-sidebar-item current>
      <a data-slot="sidebar-item-link" href="/inbox">
        <span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Inbox</span></span>
      </a>
    </lumen-sidebar-item>
    <lumen-sidebar-item>
      <a data-slot="sidebar-item-link" href="/projects">
        <span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Projects</span></span>
      </a>
    </lumen-sidebar-item>
  </nav>
</lumen-sidebar>
`,
  SearchDialog: `${elementsHeader}

<lumen-search-dialog-trigger target="component-search"><a href="/docs/components">Search components</a></lumen-search-dialog-trigger>
<lumen-search-dialog id="component-search" title-label="Search components"></lumen-search-dialog>

<script type="module">
  // Illustrative only: query your search index or API, and pass signal to fetch so stale requests stop.
  const pages = [
    { description: 'Modal content for a focused task.', href: '/docs/components/dialog', title: 'Dialog' },
    { description: 'Confirms a destructive action.', href: '/docs/components/alert-dialog', title: 'AlertDialog' },
    { description: 'A palette of actions people can filter.', href: '/docs/components/command', title: 'Command' },
    { description: 'Text entry that picks from a list.', href: '/docs/components/combobox', title: 'Combobox' },
    { description: 'A native search input for forms.', href: '/docs/components/search-field', title: 'SearchField' },
    { description: 'A side panel for secondary work.', href: '/docs/components/sheet', title: 'Sheet' }
  ]

  document.getElementById('component-search').search = query => {
    const terms = query.toLowerCase()

    return pages.filter(page => \`\${page.title} \${page.description}\`.toLowerCase().includes(terms))
  }
</script>
`,
  SearchDialogTrigger: `${elementsHeader}

<lumen-search-dialog-trigger href="/guides" target="guide-search"></lumen-search-dialog-trigger>
<lumen-search-dialog-trigger target="guide-search"><a href="/guides">Search guides</a></lumen-search-dialog-trigger>
<lumen-search-dialog id="guide-search" title-label="Search guides"></lumen-search-dialog>

<script type="module">
  // Illustrative only: query your own search index or API here.
  const guides = [
    { href: '/guides/build-an-astro-starter', title: 'Build an Astro starter' },
    { href: '/guides/build-an-editorial-article', title: 'Build an editorial article' },
    { href: '/guides/ship-a-settings-screen', title: 'Ship a settings screen' }
  ]

  document.getElementById('guide-search').search = query =>
    guides.filter(guide => guide.title.toLowerCase().includes(query.toLowerCase()))
</script>
`,
  SectionHeader: `${elementsHeader}

<lumen-section-header
  count="12"
  description="People who can view and edit this workspace."
  heading="Members"
  heading-level="3"
  help="Guests can open shared files but cannot invite new members."
  help-label="How access works"
>
  <div data-slot="section-header-actions">
    <lumen-button size="sm" variant="secondary">Invite</lumen-button>
  </div>
</lumen-section-header>
`,
  QRCodeWifi: `<script type="module">
  import { createLumenQRCode, createLumenQRCodeValue } from '@santi020k/lumen-core/qr-code'
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()

  const wifi = createLumenQRCodeValue({ type: 'wifi', ssid: 'Harbor Guest', password: 'see-you-soon' })
  const file = createLumenQRCode(wifi, { shape: 'rounded' })

  document.getElementById('guest-wifi').setAttribute('value', wifi)

  if (file.status === 'ready') {
    document.getElementById('guest-wifi-file').href = 'data:image/svg+xml,' + encodeURIComponent(file.svg)
  }
</script>

<lumen-qr-code
  id="guest-wifi"
  caption="Harbor Guest"
  label="Join the Harbor Guest Wi-Fi"
  shape="rounded"
  size="180"
></lumen-qr-code>
<lumen-button-link variant="secondary">
  <a id="guest-wifi-file" download="harbor-guest-wifi.svg">Download SVG</a>
</lumen-button-link>
`,
  SectionHeaderInline: `${elementsHeader}

<lumen-section-header
  heading="Permissions"
  heading-level="3"
  help="Only project owners can change who has access."
  help-label="Who can change access?"
  help-mode="inline"
></lumen-section-header>
`,
  Banner: `${elementsHeader}

<lumen-banner sticky aria-label="Archive">You are reading an archived version.</lumen-banner>`,
  SiteHeader: `${elementsHeader}

<!-- Below 40rem the default header opens its links below the brand; collapse="sheet" opens them in a sheet. -->
<lumen-site-header nav-label="Example site" sticky="false">
  <div data-slot="site-header-brand"><a href="/">Acme</a></div>
  <a aria-current="page" href="/docs">Docs</a>
  <a href="/components">Components</a>
  <a href="/pricing">Pricing</a>
  <div data-slot="site-header-actions">
    <lumen-theme-toggle></lumen-theme-toggle>
    <lumen-button-link><a href="/start">Get started</a></lumen-button-link>
  </div>
</lumen-site-header>

<lumen-site-header collapse="sheet" close-label="Close menu" nav-label="Sheet example site" sticky="false">
  <div data-slot="site-header-brand"><a href="/">Acme</a></div>
  <a href="/docs">Docs</a>
  <a href="/components">Components</a>
  <a href="/pricing">Pricing</a>
  <div data-slot="site-header-actions">
    <lumen-button-link><a href="/start">Get started</a></lumen-button-link>
  </div>
</lumen-site-header>
`,
  SecretValue: `${elementsHeader}
<lumen-secret-value id="demo-api-key" label="Sandbox API key" auto-hide-after="30000"></lumen-secret-value>
<lumen-secret-value label="Demo door PIN" mask="••••">
  <!-- Opt-in: template content is present in page source. -->
  <template data-slot="secret-value-source">0000</template>
</lumen-secret-value>

<script type="module">
  // Illustrative only: request the value from your server on reveal.
  document.querySelector('#demo-api-key').addEventListener('ui:secret-value-request', event => {
    event.detail.respondWith(new Promise(resolve => {
      setTimeout(() => resolve('demo_sk_0000_not_a_real_key'), 600)
    }))
  })
</script>`,
  SecretValueDots: `${elementsHeader}
<lumen-secret-value auto-hide-after="30000" dots id="demo-recovery-code" label="Recovery code" mask-length="12"></lumen-secret-value>

<script type="module">
  // Illustrative only: request the value from your server on reveal.
  document.querySelector('#demo-recovery-code').addEventListener('ui:secret-value-request', event => {
    event.detail.respondWith('demo-0000-0000')
  })
</script>`,
  SeatMap: `${elementsHeader}

<lumen-seat-map
  label="Choose your seats"
  max="4"
  name="seats"
  plan="ooo oooooo ooo
oox oooxxo ooo
ooo oxxxxo hho
oxx oooxxo ooo

ooo oooooo ooo
xxo xxooxx oox
ooo oohhoo ooo
ww   oooo   ww"
  stage="Screen"
></lumen-seat-map>
`,
  SeatMapPlane: `<script type="module">
  import { createLumenSeatRows } from '@santi020k/lumen-core'
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()

  document.querySelector('#cabin').rows = createLumenSeatRows({
    pattern: 'ABC DEF',
    start: 10,
    rows: 8,
    spaceBefore: [12],
    notes: { 12: 'Exit' },
    skip: ['12A', '12F'],
    taken: ['10A', '10B', '11D', '13C', '14E', '14F', '16A', '16B', '16C', '17D'],
    held: ['15A'],
    tiers: [
      { id: 'standard', from: 10, to: 11 },
      { id: 'legroom', from: 12, to: 13 },
      { id: 'standard', from: 14, to: 17 }
    ]
  })
</script>

<lumen-seat-map
  id="cabin"
  default-value='["15D", "15E"]'
  label="Choose 2 seats"
  layout="cabin"
  max="2"
  name="seats"
  tiers='[
    { "id": "standard", "label": "Standard", "price": "Included" },
    { "id": "legroom", "label": "Extra legroom", "price": "$24", "tone": "accent" }
  ]'
></lumen-seat-map>
`,
  SeatMapTheater: `<script type="module">
  import { parseLumenSeatPlan } from '@santi020k/lumen-core'
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()

  const plan = [
    'ooo xxxo ooo',
    'oooo oxxoo oooo',
    'xxoo ooooo ooxx',
    'ooooo oooooo ooooo',
    '',
    'oooooo oooooo oooooo',
    'wwoooo oooooo oooohh'
  ].join('\\n')

  document.querySelector('#theater').rows = parseLumenSeatPlan(plan, {
    tiers: [
      { id: 'front', from: 1, to: 2 },
      { id: 'stalls', from: 3, to: 4 },
      { id: 'back', from: 5, to: 6 }
    ]
  })
</script>

<lumen-seat-map
  id="theater"
  label="Choose your seats"
  layout="arc"
  max="6"
  name="seats"
  size="sm"
  tiers='[
    { "id": "front", "label": "Front", "price": "$60", "tone": "accent" },
    { "id": "stalls", "label": "Stalls", "price": "$45" },
    { "id": "back", "label": "Back", "price": "$30", "tone": "neutral" }
  ]'
></lumen-seat-map>
`,
  SeatMapTables: `<script type="module">
  import { parseLumenSeatPlan } from '@santi020k/lumen-core'
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()

  const tables = ['xxoooooo', 'oooohhoo', 'xxxxxxxx', 'ooooooww', 'oxxooooo']

  document.querySelector('#tables').sections = tables.map((seats, index) => {
    const label = String(index + 1)

    return { id: 'table-' + label, label, rows: parseLumenSeatPlan(label + ': ' + seats) }
  })
</script>

<lumen-seat-map
  id="tables"
  label="Choose where you sit"
  layout="tables"
  max="2"
  name="seats"
  stage="Dance floor"
></lumen-seat-map>
`,
  SeatMapCapacity: `${elementsHeader}

<lumen-seat-map capacity='{ "total": 80, "taken": 52 }' label="Main hall"></lumen-seat-map>
`,
  DataTable: `${elementsHeader}

<p aria-live="polite"><span data-selected-count>0</span> of 3 selected</p>

<lumen-data-table
  id="ex-datatable"
  columns='[
    { "header": "Package", "key": "package", "record": "title", "sortable": true },
    { "header": "Target", "key": "target", "secondary": true },
    { "header": "Downloads", "key": "downloads", "sort": "number", "sortable": true }
  ]'
  layout="condensed"
  name="packages"
  rows='[
    { "downloads": { "label": "24,800", "sortValue": 24800 }, "package": "@santi020k/lumen-astro", "rowValue": "astro", "target": "Astro" },
    { "downloads": { "label": "8,450", "sortValue": 8450 }, "package": "@santi020k/lumen-react", "rowValue": "react", "target": "React" },
    { "downloads": { "label": "5,120", "sortValue": 5120 }, "package": "@santi020k/lumen-elements", "rowValue": "elements", "target": "Custom elements" }
  ]'
  selectable
></lumen-data-table>

<script type="module">
  const count = document.querySelector('[data-selected-count]')

  document.getElementById('ex-datatable')?.addEventListener('ui:data-table-selection-change', event => {
    if (count) count.textContent = String(event.detail.values.length)
  })
</script>
`,
  DataTableStates: `${elementsHeader}

<lumen-stack gap="related">
  <lumen-data-table
    columns='[
      { "header": "Invoice", "key": "invoice", "record": "title" },
      { "header": "Customer", "key": "customer" },
      { "header": "Amount", "key": "amount", "numeric": true, "record": "trailing" }
    ]'
    loading
    loading-label="Loading invoices"
    rows="[]"
  ></lumen-data-table>
  <lumen-data-table
    columns='[
      { "header": "Invoice", "key": "invoice", "record": "title" },
      { "header": "Customer", "key": "customer" },
      { "header": "Amount", "key": "amount", "numeric": true, "record": "trailing" }
    ]'
    empty-label="No invoices match these filters."
    rows="[]"
  ></lumen-data-table>
</lumen-stack>
`,
  InlineEdit: `<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements(['InlineEdit', 'Stack'])
</script>

<lumen-stack gap="group">
  <lumen-inline-edit
    heading-level="3"
    label="Project name"
    maxlength="80"
    name="projectName"
    required
    value="Atlas"
  ></lumen-inline-edit>
  <lumen-inline-edit
    label="Description"
    multiline
    name="description"
    placeholder="Add a short description"
  ></lumen-inline-edit>
</lumen-stack>

<script type="module">
  // Illustrative only: send the change to your server and reject when the request fails.
  const saveProject = async (field, value) => {
    const response = await fetch('/api/project', {
      body: JSON.stringify({ [field]: value }),
      headers: { 'Content-Type': 'application/json' },
      method: 'PATCH'
    })

    if (!response.ok) throw new Error('Could not save the project.')
  }

  document.addEventListener('ui:inline-edit-change', event => {
    const { name, revert, value } = event.detail

    // Show the previous value again when the request fails.
    saveProject(name, value).catch(revert)
  })
</script>
`,
  PromptSuggestions: `${elementsHeader}

<lumen-stack gap="related">
  <lumen-prompt-suggestions
    suggestions='[{"label":"Summarize the release","value":"Summarize the changes in this release."},{"label":"Find breaking changes","value":"List the breaking changes and how to migrate each one."},{"label":"Draft release notes"}]'
    target="suggestion-prompt"
  ></lumen-prompt-suggestions>
  <lumen-prompt-composer id="suggestion-prompt" label="Ask about your project"></lumen-prompt-composer>
</lumen-stack>
`,
  RadioCard: `${elementsHeader}
<fieldset>
  <legend>Workspace preferences</legend>
  <lumen-radio-card variant="soft">
    <label>
      <input type="radio" name="workspace" value="personal" checked aria-labelledby="radio-label" aria-describedby="radio-description">
      <span data-slot="selection-card-content">
        <span data-slot="selection-card-label" id="radio-label">Personal workspace</span>
        <span data-slot="selection-card-description" id="radio-description">A focused space for your own projects.</span>
        <span data-slot="selection-card-addon">One member</span>
      </span>
    </label>
  </lumen-radio-card>
</fieldset>`,
  CheckboxCard: `${elementsHeader}
<fieldset>
  <legend>Workspace preferences</legend>
  <lumen-checkbox-card variant="soft">
    <label>
      <input type="checkbox" name="workspace" value="personal" checked aria-labelledby="checkbox-label" aria-describedby="checkbox-description">
      <span data-slot="selection-card-content">
        <span data-slot="selection-card-label" id="checkbox-label">Personal workspace</span>
        <span data-slot="selection-card-description" id="checkbox-description">A focused space for your own projects.</span>
        <span data-slot="selection-card-addon">One member</span>
      </span>
    </label>
  </lumen-checkbox-card>
</fieldset>`,
  WorldMap: `<script type="module">
  import { defineLumenWorldMap, LumenWorldMapElement } from '@santi020k/lumen-elements/components/world-map'
  import { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'
  import '@santi020k/lumen-elements/styles.css'

  defineLumenWorldMap()
  const map = document.querySelector('lumen-world-map')
  if (map instanceof LumenWorldMapElement) map.countries = lumenWorldMapCountries
</script>

<lumen-world-map label="Sample destinations" highlighted-countries='["CO", "JP", "PT"]'></lumen-world-map>`,
  NumberField: `<lumen-number-field aria-label="Seats" min="1" max="10" value="3"
  decrement-label="Remove a seat" increment-label="Add a seat"></lumen-number-field>`,
  AmountField: `<lumen-amount-field name="amount" locale="es-CO" default-value="1234.50"
  aria-label="Amount COP"></lumen-amount-field>`,
  FunnelChart: `<lumen-funnel-chart
  id="example-funnel-chart"
  aria-label="Activation funnel"
  heading="Activation funnel"
  description="People in the August acquisition cohort"
></lumen-funnel-chart>

<!-- In a module processed by your bundler, after the chart markup. -->
<script type="module">
import { defineLumenChartElements, LumenFunnelChartElement } from '@santi020k/lumen-elements/charts'

defineLumenChartElements(['FunnelChart'])

const chart = document.getElementById('example-funnel-chart')

if (chart instanceof LumenFunnelChartElement) {
  chart.data = [
    { id: 'visited', label: 'Visited', value: 600 },
    { id: 'signed-up', label: 'Signed up', value: 180 },
    { id: 'activated', label: 'Activated', value: 96 }
  ]
}
</script>
`,
  BoxPlot: `<lumen-box-plot
  id="example-box-plot"
  aria-label="Response-time distribution"
  heading="Response-time distribution"
  description="Precomputed statistics · milliseconds"
  domain-min="0" domain-max="200"
></lumen-box-plot>

<!-- In a module processed by your bundler, after the chart markup. -->
<script type="module">
import { defineLumenChartElements, LumenBoxPlotElement } from '@santi020k/lumen-elements/charts'

defineLumenChartElements(['BoxPlot'])

const chart = document.getElementById('example-box-plot')

if (chart instanceof LumenBoxPlotElement) {
  chart.data = [
    { id: 'search', label: 'Search', min: 40, q1: 58, median: 72, q3: 92, max: 115, outliers: [140] },
    { id: 'checkout', label: 'Checkout', min: 65, q1: 80, median: 105, q3: 130, max: 160, outliers: [190] }
  ]
  chart.valueFormatter = value => String(value) + ' ms'
}
</script>
`,
  LollipopChart: `<lumen-lollipop-chart
  id="example-lollipop-chart"
  aria-label="Team scores, current quarter"
  heading="Team performance"
  description="Score out of 100 · highest first"
  domain-min="0" domain-max="100"
  value-label="Score"
></lumen-lollipop-chart>

<!-- In a module processed by your bundler, after the chart markup. -->
<script type="module">
import { defineLumenChartElements, LumenLollipopChartElement } from '@santi020k/lumen-elements/charts'

defineLumenChartElements(['LollipopChart'])

const chart = document.getElementById('example-lollipop-chart')

if (chart instanceof LumenLollipopChartElement) {
  chart.data = [
    { id: 'engineering', label: 'Engineering', value: 91 },
    { id: 'design', label: 'Design', value: 88 },
    { id: 'support', label: 'Support', value: 74 }
  ]
}
</script>
`,
  DumbbellChart: `<lumen-dumbbell-chart
  id="example-dumbbell-chart"
  aria-label="Team scores, previous and current quarter"
  heading="Progress by team"
  description="Score out of 100 · previous to current quarter"
  domain-min="0" domain-max="100"
  reference-label="Previous" value-label="Current"
></lumen-dumbbell-chart>

<!-- In a module processed by your bundler, after the chart markup. -->
<script type="module">
import { defineLumenChartElements, LumenDumbbellChartElement } from '@santi020k/lumen-elements/charts'

defineLumenChartElements(['DumbbellChart'])

const chart = document.getElementById('example-dumbbell-chart')

if (chart instanceof LumenDumbbellChartElement) {
  chart.data = [
    { id: 'design', label: 'Design', reference: 62, value: 88 },
    { id: 'engineering', label: 'Engineering', reference: 76, value: 91 },
    { id: 'support', label: 'Support', reference: 81, value: 74 }
  ]
}
</script>
`,
  BulletChart: `<lumen-bullet-chart
  id="example-bullet-chart"
  aria-label="Delivery performance, current quarter"
  heading="On-time delivery"
  description="Completed deliveries within the service window"
  domain-min="0" domain-max="100"
  value="86" target="95" value-label="Actual" target-label="Goal"
></lumen-bullet-chart>

<!-- In a module processed by your bundler, after the chart markup. -->
<script type="module">
import { defineLumenChartElements, LumenBulletChartElement } from '@santi020k/lumen-elements/charts'

defineLumenChartElements(['BulletChart'])

const chart = document.getElementById('example-bullet-chart')

if (chart instanceof LumenBulletChartElement) {
  chart.ranges = [
    { end: 70, label: 'Developing' },
    { end: 90, label: 'Consistent' },
    { end: 100, label: 'Excellent' }
  ]
  chart.valueFormatter = value => String(value) + '%'
}
</script>
`,
  AttachmentList: `${elementsHeader}
<lumen-attachment-list aria-label="Files">
  <li><lumen-attachment><strong>Example file</strong><button type="button">Remove</button></lumen-attachment></li>
</lumen-attachment-list>`,
  AttachmentPreview: `${elementsHeader}
<lumen-attachment-preview aria-label="Image attachment" content-type="image/webp" error-label="Could not load the preview.">
  <div data-slot="attachment-preview-media"><img data-ui-attachment-preview-image src="/demo-media/coast-morning.webp" alt="Waves breaking over dark rocks on a misty coastline at sunrise"></div>
  <p data-slot="attachment-preview-fallback" data-ui-attachment-preview-message role="status"></p>
  <p>coast-morning.webp</p>
  <div data-slot="attachment-preview-actions"><a href="/demo-media/coast-morning.webp" download>Download</a></div>
</lumen-attachment-preview>`,
  // lumen-cover-image styles its image child; it has no image attribute.
  CoverImage: `${elementsHeader}

<lumen-grid gap="md" style="--ui-grid-min: 14rem">
  <lumen-cover-image>
    <lumen-image radius="none">
      <img alt="A mountain lake at dusk" src="/demo-media/lake-dusk.webp" width="1440" height="960" />
    </lumen-image>
  </lumen-cover-image>
  <lumen-cover-image hover>
    <lumen-image radius="none">
      <img alt="Waves breaking over dark rocks on a misty coastline at sunrise" src="/demo-media/coast-morning.webp" width="1440" height="960" />
    </lumen-image>
  </lumen-cover-image>
</lumen-grid>
`,
  Descriptions: compoundDescriptionsElementsExample,
  DescriptionItem: compoundDescriptionsElementsExample,
  DescriptionTerm: compoundDescriptionsElementsExample,
  DescriptionDetail: compoundDescriptionsElementsExample,

  DialogHeader: compoundDialogElementsExample,
  DialogTitle: compoundDialogElementsExample,
  DialogBody: compoundDialogElementsExample,
  DialogFooter: compoundDialogElementsExample,
  DialogClose: compoundDialogElementsExample,
  DotTransition: `<lumen-dot-transition><p id="project-state">Project saved</p></lumen-dot-transition>
<lumen-button id="change-message">Change message</lumen-button>

<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements(['Button', 'DotTransition'])

  const message = document.querySelector('#project-state')

  document.querySelector('#change-message').addEventListener('click', () => {
    message.textContent = message.textContent === 'Project saved' ? 'Project shared' : 'Project saved'
  })
</script>`,
  DotMorph: `<lumen-dot-morph id="mark" label="Diamond" path="M12 1 23 12 12 23 1 12Z"></lumen-dot-morph>
<lumen-button id="change-mark">Change shape</lumen-button>

<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements(['Button', 'DotMorph'])

  const mark = document.querySelector('#mark')

  document.querySelector('#change-mark').addEventListener('click', () => {
    const star = mark.getAttribute('label') === 'Diamond'

    mark.setAttribute('label', star ? 'Star' : 'Diamond')
    mark.setAttribute('path', star ? 'M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z' : 'M12 1 23 12 12 23 1 12Z')
  })
</script>`,
  DialogForm: `<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements([
    'Button', 'Dialog', 'DialogBody', 'DialogClose', 'DialogFooter', 'DialogForm', 'DialogHeader', 'DialogTitle',
    'ErrorSummary', 'Field', 'FieldError', 'Input', 'Label'
  ])
</script>

<lumen-button data-ui-dialog-trigger="rename-dialog">Rename project</lumen-button>
<lumen-dialog id="rename-dialog">
  <dialog aria-labelledby="rename-title">
    <lumen-dialog-form failure-message="The project was not renamed. Try again.">
      <form data-ui-form id="rename-form" method="dialog">
        <lumen-dialog-header><lumen-dialog-title><h2 id="rename-title">Rename project</h2></lumen-dialog-title></lumen-dialog-header>
        <lumen-dialog-body>
          <lumen-error-summary hidden aria-labelledby="rename-errors-heading"><h2 id="rename-errors-heading">Check these fields</h2><ul></ul></lumen-error-summary>
          <lumen-field>
            <lumen-label id="project-name-label">Project name</lumen-label>
            <lumen-input aria-labelledby="project-name-label" data-error-required="Enter a project name." id="project-name" name="name" required></lumen-input>
            <lumen-field-error hidden></lumen-field-error>
          </lumen-field>
        </lumen-dialog-body>
        <lumen-dialog-footer>
          <lumen-dialog-close><button type="button">Cancel</button></lumen-dialog-close>
          <lumen-button type="submit">Rename</lumen-button>
        </lumen-dialog-footer>
      </form>
    </lumen-dialog-form>
  </dialog>
</lumen-dialog>

<script type="module">
  // Illustrative only: send the values to your server.
  document.getElementById('rename-form')?.addEventListener('ui:dialog-form-submit', event => {
    const name = event.detail.values.get('name')

    // Call waitUntil before the listener returns, so the dialog stays open while the request runs.
    event.detail.waitUntil(new Promise(resolve => {
      setTimeout(() => resolve(name === 'taken'
        ? [{ controlId: 'project-name', message: 'That name is taken.', name: 'name' }]
        : undefined), 800)
    }))
  })
</script>
`,

  ChangeSummary: `<lumen-change-summary id="review" label="Review changes" summary="1 changed field"></lumen-change-summary>
<script type="module">
  import { defineLumenChangeSummary } from '@santi020k/lumen-elements/components/dashboard'
  defineLumenChangeSummary()
  document.getElementById('review').items = [
    { id: 'owner', label: 'Owner', before: 'Alice', after: 'Bob', changed: true }
  ]
</script>`,
  FilterBar: `${elementsHeader}
<lumen-filter-bar aria-label="Filters">
  <details open>
    <summary>Filters</summary>
    <div class="ui-filter-bar__controls">
      <lumen-search-field aria-label="Search records"></lumen-search-field>
    </div>
  </details>
  <div class="ui-filter-bar__active">
    <lumen-button aria-label="Remove status: Active" size="sm" variant="outline">Status: Active<lumen-icon name="x"></lumen-icon></lumen-button>
  </div>
  <p class="ui-filter-bar__results" role="status" aria-live="polite" aria-atomic="true">12 matching records</p>
</lumen-filter-bar>`,
  VirtualList: `<lumen-virtual-list id="records" mode="data" role="list" aria-label="Records"></lumen-virtual-list>
<script type="module">
  import { createLumenVirtualCollectionController } from '@santi020k/lumen-core'

  const root = document.getElementById('records')
  if (root) {
    const controller = createLumenVirtualCollectionController(root, {
      items: Array.from({ length: 10000 }, (_, id) => ({ id })),
      getKey: record => record.id,
      itemSize: 44,
      renderItem: record => {
        const row = document.createElement('div')
        row.textContent = \`Record \${record.id + 1}\`
        return row
      }
    })
    // Call controller.destroy() when removing this view.
  }
</script>`,

  Toast: `<lumen-button id="show-preview-toast">Show success toast</lumen-button>
<lumen-toast variant="success">
  <strong>Static feedback</strong>
  <p>This message remains readable without JavaScript.</p>
</lumen-toast>

<script type="module">
  import { defineLumenElements, LumenToast } from '@santi020k/lumen-elements'

  defineLumenElements()

  document.getElementById('show-preview-toast')?.addEventListener('click', () => {
    LumenToast.create({
      title: 'Preview saved',
      description: 'Example feedback; no data is persisted.',
      variant: 'success'
    })
  })
</script>
`,
  ImageComparison: `${elementsHeader}

<lumen-image-comparison
  label="Compare the landscape treatment"
  before-label="Original"
  after-label="Color adjusted"
  ratio="1.5"
  value="50"
>
  <img slot="before" alt="A muted, low-contrast view of a mountain lake at dusk" src="/demo-media/lake-dusk-muted.webp" width="1440" height="960" />
  <img slot="after" alt="The same mountain lake with warmer light and deeper color" src="/demo-media/lake-dusk.webp" width="1440" height="960" />
  <p>Illustrative color treatment with matching framing.</p>
</lumen-image-comparison>
`,
  Parallax: `${elementsHeader}

<lumen-grid style="align-items: start;">
  <lumen-parallax clip from="-8" to="8" zoom="1.2" style="border-radius: var(--ui-radius-lg);">
    <lumen-image radius="none">
      <img alt="A still mountain lake at dusk with warm light on the peaks" src="/demo-media/lake-dusk.webp" width="1440" height="960" />
    </lumen-image>
  </lumen-parallax>
  <lumen-parallax from="10" to="-10">
    <lumen-card>
      <strong>Depth without JavaScript</strong>
      <p>The framed image drifts inside its clipped frame and this card moves past it while the section scrolls. Reduced motion keeps both still.</p>
    </lumen-card>
  </lumen-parallax>
</lumen-grid>
`,
  Code: `${elementsHeader}

<lumen-code data-code-theme="auto" variant="block">
  <figcaption class="ui-code__header">
    <span class="ui-code__dots" aria-hidden="true">
      <span class="ui-code__dot ui-code__dot--red"></span>
      <span class="ui-code__dot ui-code__dot--yellow"></span>
      <span class="ui-code__dot ui-code__dot--green"></span>
    </span>
    <span class="ui-code__meta">
      <span class="ui-code__language">ts</span>
      <span class="ui-code__label">theme.ts</span>
    </span>
  </figcaption>
  <pre><code>const theme = "lumen";
const accent = "hsl(var(--accent))";</code></pre>
</lumen-code>
`,
  ErrorState: `${elementsHeader}

<lumen-error-state id="projects-error" aria-labelledby="projects-error-title">
  <lumen-illustration
    aria-hidden="true"
    data-slot="error-state-graphic"
    variant="error"
  ></lumen-illustration>
  <div data-slot="error-state-content">
    <h2 data-slot="error-state-title" id="projects-error-title">Could not load projects</h2>
    <p data-slot="error-state-description">
      Check your connection and try again. Your existing projects are unchanged.
    </p>
    <p data-slot="error-state-reference">Reference: <code>REQ-4F82</code></p>
  </div>
  <div data-slot="error-state-actions">
    <lumen-button size="sm">Try again</lumen-button>
    <a class="ui-button ui-button--secondary ui-button--sm" href="/docs">Open help</a>
  </div>
</lumen-error-state>

<!-- Elements styles the not-found kind; author its copy and the link home. -->
<lumen-error-state kind="not-found" aria-labelledby="missing-page-title">
  <div aria-hidden="true" data-slot="error-state-graphic">
    <span data-slot="error-state-icon"><lumen-icon name="file-question-mark"></lumen-icon></span>
  </div>
  <div data-slot="error-state-content">
    <h2 data-slot="error-state-title" id="missing-page-title">Page not found</h2>
    <p data-slot="error-state-description">This page does not exist or has moved.</p>
  </div>
  <div data-slot="error-state-actions">
    <lumen-button-link><a href="/docs">Go to the docs</a></lumen-button-link>
  </div>
</lumen-error-state>
`,
  Image: `<img
  alt="Lumen UI logo"
  class="ui-image"
  decoding="async"
  height="80"
  loading="lazy"
  src="/logo.svg"
  width="268"
/>
`,
  Combobox: `${elementsHeader}

<lumen-combobox data-ui-combobox>
  <label class="ui-label" for="ex-frameworks-input">Framework</label>
  <input
    aria-autocomplete="list"
    aria-controls="ex-frameworks"
    aria-expanded="false"
    class="ui-input"
    id="ex-frameworks-input"
    placeholder="Search frameworks"
    role="combobox"
    type="text"
  />
  <div class="ui-combobox__list" hidden id="ex-frameworks" role="listbox">
    <button data-ui-combobox-option data-value="Astro" role="option" type="button">Astro</button>
    <button data-ui-combobox-option data-value="React" role="option" type="button">React</button>
    <button data-ui-combobox-option data-value="Web Components" role="option" type="button">Web Components</button>
  </div>
</lumen-combobox>

<lumen-combobox data-ui-combobox data-mode="select">
  <label class="ui-label" for="ex-countries-input">Country</label>
  <input
    aria-autocomplete="list"
    aria-controls="ex-countries"
    aria-expanded="false"
    autocomplete="off"
    class="ui-input"
    id="ex-countries-input"
    role="combobox"
    type="text"
    value="Colombia"
  />
  <lumen-button
    aria-label="Clear country"
    class="ui-combobox__clear"
    data-ui-combobox-clear
    hidden
    size="icon"
    variant="ghost"
  >
    <lumen-icon name="x"></lumen-icon>
  </lumen-button>
  <input data-ui-combobox-value name="country" type="hidden" value="co" />
  <div class="ui-combobox__list" hidden id="ex-countries" role="listbox">
    <button data-ui-combobox-option data-value="co" role="option" type="button">Colombia</button>
    <button data-ui-combobox-option data-value="jp" role="option" type="button">Japan</button>
    <button data-ui-combobox-option data-value="pe" role="option" type="button">Peru</button>
  </div>
  <div class="ui-combobox__empty" data-message="No countries match" data-state="closed" data-ui-combobox-empty role="status"></div>
</lumen-combobox>
`,
  Field: `${elementsHeader}

<form data-ui-form>
  <lumen-field label="Email" hint="We only use this for release notes." required>
    <lumen-input name="email" type="email" data-error-required="Add an email address."></lumen-input>
  </lumen-field>
  <lumen-button type="submit">Request access</lumen-button>
</form>
`,
  Form: `${elementsHeader}

<form data-ui-form>
  <section class="ui-error-summary" data-ui-error-summary hidden tabindex="-1" aria-labelledby="form-errors-heading">
    <h2 id="form-errors-heading">There is a problem</h2>
    <ul></ul>
  </section>
  <lumen-field label="Workspace name" required>
    <lumen-input name="name" data-error-required="Enter a workspace name."></lumen-input>
  </lumen-field>
  <lumen-button type="submit">Save workspace</lumen-button>
</form>
`
}

const reactHookByComponent: Record<string, string> = {
  KanbanBoard: 'useKanban',
  KanbanColumn: 'useKanban',
  RichTextEditor: 'useRichTextEditor',
  Schedule: 'useSchedule',
  ThemeBuilder: 'useThemeBuilder'
}

const getReactHookExample = (name: string): string | undefined => {
  const hookName = reactHookByComponent[name]
  const code = hookName ? reactHooksReference.find(hook => hook.name === hookName)?.code : undefined

  return code ? `'use client'\n\n${code}\n` : undefined
}

elementsOverrides.WorldMapSolid = (elementsOverrides.WorldMap ?? '').replaceAll(
  '<lumen-world-map label="Sample destinations"',
  '<lumen-world-map variant="solid" animated="false" labels=\'{"JP":"日本"}\' list-label="Explore a country" style="--ui-world-map-highlight: hsl(var(--accent))" label="Sample destinations with a solid map style"'
)

elementsOverrides.WorldMapRegions = elementsOverrides.WorldMapSolid.replaceAll(
  'variant="solid" animated="false" labels=\'{"JP":"日本"}\' list-label="Explore a country"',
  'initial-view="highlighted" variant="solid" animated="false"'
)
  .replaceAll('["CO", "JP", "PT"]', '["PT", "ES", "CH", "DE", "IT"]')
  .replaceAll('Sample destinations with a solid map style', 'Sample European destinations')

elementsOverrides.WorldMapAssemble = (elementsOverrides.WorldMap ?? '').replaceAll(
  '<lumen-world-map label="Sample destinations"',
  '<lumen-world-map animated="assemble" label="Sample destinations"'
)

elementsOverrides.WorldMapRoutes = (elementsOverrides.WorldMap ?? '').replaceAll(
  `<lumen-world-map label="Sample destinations" highlighted-countries='["CO", "JP", "PT"]'></lumen-world-map>`,
  `<lumen-world-map
  animated="assemble"
  highlighted-countries='["CO", "US", "ES", "JP"]'
  label="World map showing sample trips"
  routes='[
    { "from": "CO", "to": "US", "status": "done" },
    { "from": "CO", "to": "ES", "status": "done" },
    { "from": "ES", "to": { "label": "Tokyo", "latitude": 35.68, "longitude": 139.69 } }
  ]'
></lumen-world-map>`
)

const toDioxusSnippets = (name: string, options: BuildSnippetsOptions): FrameworkSnippet[] => {
  const code = options.dioxus === false ? undefined : getDioxusExample(name)

  return code === undefined ? [] : [{ code, label: 'Dioxus', lang: 'rust' }]
}

// React DataTable renders details from a callback and owns its selection state, so the Astro
// detailsKey and selection-count script become props here.
const reactDataTableBody = `<DataTable
  collapseLabel="Hide notes"
  columns={columns}
  detailsLabel="Package notes"
  expandLabel="Show notes"
  layout="condensed"
  name="packages"
  renderDetails={row => String(row.notes ?? '')}
  rows={rows}
  selectable
/>`

// Live examples may mount docs-only Astro components. Their copyable code uses the public starter instead.
const publicStarters: Partial<Record<string, () => string>> = { Icon: () => iconSnippet() }

const importsPrivateModule = (frontmatter: string): boolean =>
  frontmatter
    .split('\n')
    .some(line => line.trimStart().startsWith('import ') && (line.includes(" from '.") || line.includes(' from ".')))

export const buildSnippets = (name: string, example: string, options: BuildSnippetsOptions = {}): FrameworkSnippet[] => {
  const starter = importsPrivateModule(splitExample(example).frontmatter) ? publicStarters[name] : undefined
  const raw = starter?.() ?? example
  const { body, frontmatter } = splitExample(raw)
  // Only the Astro render-prop examples need hand-written adapters. Keep ordinary form markup intact.
  const translateForm = (name === 'Field' || name === 'Form') && !/<Field\b[^>]*>\s*\{\s*\([^)]*\)\s*=>/u.test(body)
  let reactBody = body

  if (name === 'DataTable') reactBody = reactDataTableBody
  else if (name === 'Tabs') reactBody = body.replaceAll('initialValue=', 'defaultValue=')
  else if (name === 'Rating')
    // React controls `value`, so a rating people can change starts from `defaultValue`.
    reactBody = transformMarkup(body, (tag, start) => {
      const text = body.slice(start, tag.end)
      const isReadonly = /\sreadonly(?=[\s/>])/u.test(text)

      return {
        end: tag.end,
        text: tag.name === 'Rating' && !isReadonly ? text.replaceAll(' value=', ' defaultValue=') : text
      }
    })
  else if (name === 'PhoneInput')
    reactBody = transformMarkup(body, (tag, start) => ({
      end: tag.end,
      text:
        tag.name === 'PhoneInput' && !tag.closing
          ? body
              .slice(start, tag.end)
              .replaceAll('countryValue=', 'defaultCountryValue=')
              .replaceAll(' value=', ' defaultValue=')
          : body.slice(start, tag.end)
    }))

  return [
    { code: toAstroSnippet(raw), label: 'Astro', lang: 'astro' },
    {
      code:
        (translateForm ? undefined : reactOverrides[name]) ??
        getReactHookExample(name) ??
        toReactSnippet(reactBody, frontmatter),
      label: 'React',
      lang: 'tsx'
    },
    {
      code:
        (translateForm ? undefined : elementsOverrides[name]) ??
        (elementsDataCharts.has(name) ? toElementsDataChartSnippet(name, body, frontmatter) : toElementsSnippet(body)),
      label: 'Elements',
      lang: 'html'
    },
    ...toDioxusSnippets(name, options)
  ]
}
