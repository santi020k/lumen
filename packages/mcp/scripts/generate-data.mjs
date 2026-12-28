// Build-time snapshot generator for the Lumen MCP server.
//
// Reads the authoritative sources in the monorepo (component catalog, Astro
// component files, design tokens, registry manifest, and llms.txt agent rules)
// and writes a single self-contained JSON payload the published server reads at
// runtime. This keeps @santi020k/lumen-mcp installable without the whole repo.
import { createHash, randomUUID } from 'node:crypto'
import { access, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import ts from 'typescript'

import {
  describeSection as describeDioxusSection,
  componentNames as dioxusComponentNames,
  dioxusReferenceLink,
  dioxusReferenceUrl,
  dioxusRepositoryUrl,
  findReferenceTable,
  blockText as markdownBlockText,
  parseReference as parseDioxusReference,
  presentableExample as presentableDioxusExample,
  readReferenceTitle as readDioxusReferenceTitle,
  rustFiles,
  unwrapCodeSpan
} from '../../../scripts/lib/dioxus-catalog.mjs'
import { lucideRenamedIconNames, lucideRenamedIcons } from '../../../scripts/lib/lucide-renamed-icons.mjs'
import { parseSpacingTokens } from '../../../scripts/lib/spacing-tokens.mjs'
import { parseTypeScale } from '../../../scripts/lib/type-scale.mjs'
import { readCrateVersion } from '../../../scripts/sync-dioxus-version.mjs'

import { createCatalogHash } from './catalog-hash.mjs'
import { buildReactTypeResolver } from './react-types.mjs'
import { arkuiRegistryCommand, buildSetup, buildThemes } from './themes-setup-data.mjs'

const scriptDir = dirname(fileURLToPath(import.meta.url))

const findRepoRoot = async start => {
  let dir = start

  for (let depth = 0; depth < 10; depth += 1) {
    try {
      await access(join(dir, 'pnpm-workspace.yaml'))

      return dir
    } catch {
      const parent = dirname(dir)

      if (parent === dir) break

      dir = parent
    }
  }

  throw new Error('Could not locate repo root (pnpm-workspace.yaml).')
}

const exists = async path => {
  try {
    await access(path)

    return true
  } catch {
    return false
  }
}

const readIfExists = async path => ((await exists(path)) ? readFile(path, 'utf8') : '')

// Extract the quoted entries of `export const lumenComponentNames = [ ... ]`.
const parseComponentNames = source => {
  const match = source.match(/lumenComponentNames\s*=\s*\[([\s\S]*?)\]\s*as const/)

  if (!match) return []

  return [...match[1].matchAll(/'([^']+)'/g)].map(m => m[1])
}

const readQuotedProperty = (source, property) => new RegExp(`${property}:\\s*'([^']+)'`).exec(source)?.[1]

const parseComponentBehaviorEntry = entry => {
  const name = entry[1]
  const body = entry[2] ?? ''
  const astro = readQuotedProperty(body, 'astro')
  const elements = readQuotedProperty(body, 'elements')
  const react = readQuotedProperty(body, 'react')
  const astroRuntimeBypass = readQuotedProperty(body, 'astroRuntimeBypass')

  if (!name || !astro || !elements || !react) return []

  return [
    [
      name,
      {
        astro,
        ...(astroRuntimeBypass ? { astroRuntimeBypass } : {}),
        elements,
        react
      }
    ]
  ]
}

const parseComponentBehavior = source => {
  const match = source.match(/lumenComponentBehavior\s*=\s*\{([\s\S]*?)\}\s*as const satisfies/)

  if (!match) return new Map()

  return new Map([...match[1].matchAll(/(\w+):\s*\{([^{}]+)\}/g)].flatMap(parseComponentBehaviorEntry))
}

// Parse a `key: 'value'` object literal block into a record.
const parseTokenBlock = (source, identifier) => {
  const startStr = `${identifier} = {`
  const startIndex = source.indexOf(startStr)

  if (startIndex === -1) return {}

  const endStr = '} as const'
  const endIndex = source.indexOf(endStr, startIndex)

  if (endIndex === -1) return {}

  const block = source.slice(startIndex + startStr.length, endIndex)
  const out = {}

  for (const entry of block.matchAll(/(\w+)\s*:\s*'([^']*)'/g)) {
    out[entry[1]] = entry[2]
  }

  return out
}

const toCamel = value => value.replaceAll(/-([a-z0-9])/g, (_, character) => character.toUpperCase())

const parsePlatformColors = source => {
  if (!source) return {}

  const parsed = JSON.parse(source)
  const light = parsed.color?.light ?? {}

  return Object.fromEntries(
    Object.entries(light)
      .filter(([name]) => !name.startsWith('$'))
      .map(([name, token]) => [toCamel(name), token?.$extensions?.['com.santi020k.lumen']?.cssValue ?? token?.$value])
      .filter(([, value]) => typeof value === 'string')
  )
}

const parseVisualizationColors = source => {
  if (!source) return {}

  const parsed = JSON.parse(source)
  const light = parsed.visualization?.color?.light ?? {}

  return Object.fromEntries(
    Object.entries(light)
      .filter(([name]) => !name.startsWith('$'))
      .map(([name, token]) => [toCamel(name), token.$extensions?.['com.santi020k.lumen']?.cssValue ?? token.$value])
  )
}

// Pull the `interface Props { ... }` body out of Astro frontmatter and turn it
// into a compact list of { name, optional, type } records.
const extractInterfaceBody = source => {
  const interfaceStart = source.indexOf('interface Props')

  if (interfaceStart !== -1) {
    const braceStart = source.indexOf('{', interfaceStart)
    const end = source.indexOf('\n}', braceStart)

    if (braceStart !== -1 && end !== -1) {
      const between = source.slice(interfaceStart + 15, braceStart).trim()
      const extendsClause = between.startsWith('extends ') ? between.slice(8).trim() : null

      return { body: source.slice(braceStart + 1, end), extendsClause }
    }
  }

  return null
}

const extractTypeBody = source => {
  const typeStart = source.indexOf('type Props')

  if (typeStart !== -1) {
    const braceStart = source.indexOf('{', typeStart)
    const end = source.indexOf('\n}', braceStart)

    if (braceStart !== -1 && end !== -1) {
      const between = source.slice(typeStart + 10, braceStart).trim()

      const extendsClause = between.startsWith('=') && between.endsWith('&') ? between.slice(1, -1).trim() : null

      return { body: source.slice(braceStart + 1, end), extendsClause }
    }
  }

  return null
}

const parseProps = source => {
  const extracted = extractInterfaceBody(source) || extractTypeBody(source)

  if (!extracted?.body) return { extends: null, props: [] }

  const props = []
  const lines = extracted.body.split('\n')

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim()

    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue

    const m = trimmed.match(/^([A-Za-z_][\w-]*)(\?)?\s*:\s*(.+?);?$/)

    if (m) {
      props.push({ name: m[1], optional: Boolean(m[2]), type: m[3].trim() })

      continue
    }

    // A formatter-wrapped union puts `name?:` alone on its line and each member
    // on a following `| member` line. Consume those lines in one forward pass.
    const head = trimmed.match(/^([A-Za-z_][\w-]*)(\?)?\s*:$/)

    if (!head) continue

    const members = []

    while (index + 1 < lines.length && lines[index + 1].trim().startsWith('|')) {
      index += 1

      let member = lines[index].trim().slice(1).trim()

      if (member.endsWith(';')) member = member.slice(0, -1).trim()

      if (member) members.push(member)
    }

    if (members.length > 0) props.push({ name: head[1], optional: Boolean(head[2]), type: members.join(' | ') })
  }

  return { extends: extracted.extendsClause, props }
}

const toKebab = name =>
  name
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replaceAll(/[\s_]+/g, '-')
    .toLowerCase()

const parseMemberProps = (members, sourceFile) =>
  members.flatMap(member => {
    if (!ts.isPropertySignature(member) || !member.name || !member.type) return []

    const name = member.name.getText(sourceFile).replaceAll(/['"]/g, '')

    return [
      {
        name,
        optional: Boolean(member.questionToken),
        type: member.type.getText(sourceFile)
      }
    ]
  })

const parseTypeScriptProps = (declaration, sourceFile) => {
  if (!declaration) return { extends: null, props: [] }

  if (ts.isInterfaceDeclaration(declaration)) {
    const extended =
      declaration.heritageClauses?.flatMap(clause => clause.types.map(type => type.getText(sourceFile))).join(', ') ||
      null

    return {
      extends: extended,
      props: parseMemberProps(declaration.members, sourceFile)
    }
  }

  if (ts.isTypeAliasDeclaration(declaration)) {
    const parts = ts.isIntersectionTypeNode(declaration.type) ? [...declaration.type.types] : [declaration.type]

    const literals = parts.filter(ts.isTypeLiteralNode)

    const extended =
      parts
        .filter(part => !ts.isTypeLiteralNode(part))
        .map(part => part.getText(sourceFile))
        .join(' & ') || null

    return {
      extends: extended,
      props: literals.flatMap(literal => parseMemberProps(literal.members, sourceFile))
    }
  }

  return { extends: null, props: [] }
}

const processTypeStatement = (statement, propDeclarations) => {
  if (
    (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) &&
    statement.name.text.endsWith('Props')
  ) {
    propDeclarations.set(statement.name.text.slice(0, -5), statement)
  }
}

const processFunctionStatement = (statement, componentNameSet, componentDeclarations) => {
  if (ts.isFunctionDeclaration(statement) && statement.name && componentNameSet.has(statement.name.text)) {
    componentDeclarations.set(statement.name.text, statement)
  }
}

const processVariableStatement = (statement, componentNameSet, componentDeclarations) => {
  if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && componentNameSet.has(declaration.name.text)) {
        componentDeclarations.set(declaration.name.text, statement)
      }
    }
  }
}

const processReactStatement = (statement, componentNameSet, componentDeclarations, propDeclarations) => {
  processTypeStatement(statement, propDeclarations)

  processFunctionStatement(statement, componentNameSet, componentDeclarations)

  processVariableStatement(statement, componentNameSet, componentDeclarations)
}

// Public components can share a local props interface through a direct type alias.
// Follow only known declarations, with cycle protection, and retain their source.
const resolveLocalPropDeclarations = (declaration, propDeclarations) => {
  const declarations = []
  const visited = new Set()
  let current = declaration

  while (current && !visited.has(current)) {
    visited.add(current)

    declarations.push(current)

    if (!ts.isTypeAliasDeclaration(current) || !ts.isTypeReferenceNode(current.type)) break

    if (current.type.typeArguments?.length) break

    const name = current.type.typeName.getText()

    if (!name.endsWith('Props')) break

    current = propDeclarations.get(name.slice(0, -5))
  }

  return declarations
}

const parseReactComponents = (source, componentNames) => {
  const sourceFile = ts.createSourceFile('components.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)

  const componentNameSet = new Set(componentNames)
  const componentDeclarations = new Map()
  const propDeclarations = new Map()

  for (const statement of sourceFile.statements) {
    processReactStatement(statement, componentNameSet, componentDeclarations, propDeclarations)
  }

  return new Map(
    componentNames.map(name => {
      const componentDeclaration = componentDeclarations.get(name)
      const propsDeclaration = propDeclarations.get(name)
      const propsDeclarations = resolveLocalPropDeclarations(propsDeclaration, propDeclarations)
      const props = parseTypeScriptProps(propsDeclarations.at(-1), sourceFile)
      const dataPropsDeclaration = name === 'VirtualList' ? propDeclarations.get('VirtualListData') : undefined

      if (dataPropsDeclaration) {
        const dataProps = parseTypeScriptProps(dataPropsDeclaration, sourceFile)
        const combined = new Map(props.props.map(prop => [prop.name, prop]))

        for (const prop of dataProps.props) {
          if (prop.name !== 'children') combined.set(prop.name, { ...prop, optional: true })
        }

        props.props = [...combined.values()]
      }

      const snippets = [...propsDeclarations.toReversed(), dataPropsDeclaration, componentDeclaration]
        .filter(Boolean)
        .map(declaration => declaration.getText(sourceFile))

      return [
        name,
        {
          available: Boolean(componentDeclaration),
          props,
          source: snippets.join('\n\n')
        }
      ]
    })
  )
}

const isUppercaseLetter = char => char >= 'A' && char <= 'Z'

// Public symbols of a web package, as registry/web-api-baseline.json records them.
const webApiSymbols = (source, packageKey) => {
  if (!source) return []

  const symbols = JSON.parse(source).packages?.[packageKey]?.symbols

  return Array.isArray(symbols) ? symbols.filter(symbol => typeof symbol === 'string') : []
}

// Compound parts: public React components whose names extend a catalog component, such as
// DropdownMenuItem for DropdownMenu or ToastProvider for Toast. Catalog components keep their own
// entries, and exported types never declare a component, so neither becomes a part.
const parseReactParts = (source, symbols, componentNames) => {
  const catalog = new Set(componentNames)
  const roots = componentNames.toSorted((left, right) => right.length - left.length)
  const owners = new Map()

  for (const symbol of symbols) {
    if (catalog.has(symbol) || !isUppercaseLetter(symbol.charAt(0))) continue

    const root =
      symbol === 'IconButton'
        ? 'Button'
        : roots.find(name => symbol.startsWith(name) && isUppercaseLetter(symbol.charAt(name.length)))

    if (root) owners.set(symbol, root)
  }

  const parsed = parseReactComponents(source, [...owners.keys()])
  const parts = new Map()

  for (const [name, root] of owners) {
    const part = parsed.get(name)

    if (!part?.available) continue

    parts.set(root, [...(parts.get(root) ?? []), { name, props: part.props.props, propsExtends: part.props.extends }])
  }

  return parts
}

// Every React source module, so parts declared outside the reactSource list are found too.
const readReactSources = async directory => {
  if (!(await exists(directory))) return ''

  const fileNames = (await readdir(directory))
    .filter(fileName => fileName.endsWith('.tsx') && !fileName.endsWith('.test.tsx'))
    .sort()

  const sources = await Promise.all(fileNames.map(fileName => readFile(join(directory, fileName), 'utf8')))

  return sources.join('\n')
}

const propertyName = (property, sourceFile) => property.name?.getText(sourceFile).replaceAll(/['"]/g, '')

const unwrapExpression = expression => {
  let current = expression

  while (ts.isAsExpression(current) || ts.isParenthesizedExpression(current) || ts.isSatisfiesExpression(current)) {
    current = current.expression
  }

  return current
}

const processElementConfig = (name, config, sourceNode, sourceFile) => {
  if (!name || !ts.isObjectLiteralExpression(config)) return null

  const tagNameProperty = config.properties.find(
    entry => ts.isPropertyAssignment(entry) && propertyName(entry, sourceFile) === 'tagName'
  )

  const tagName =
    tagNameProperty && ts.isPropertyAssignment(tagNameProperty) && ts.isStringLiteral(tagNameProperty.initializer)
      ? tagNameProperty.initializer.text
      : `lumen-${toKebab(name)}`

  const attributes = config.properties.flatMap(entry => {
    if (
      ts.isPropertyAssignment(entry) &&
      propertyName(entry, sourceFile) === 'observedAttributes' &&
      ts.isArrayLiteralExpression(entry.initializer)
    ) {
      return entry.initializer.elements.filter(ts.isStringLiteral).map(attribute => attribute.text)
    }

    if (
      !ts.isPropertyAssignment(entry) ||
      !ts.isObjectLiteralExpression(entry.initializer) ||
      !['attributeClasses', 'defaults'].includes(propertyName(entry, sourceFile))
    )
      return []

    return entry.initializer.properties.map(attribute => propertyName(attribute, sourceFile)).filter(Boolean)
  })

  return {
    config: {
      attributes: [...new Set(attributes)].sort(),
      source: sourceNode.getText(sourceFile),
      tagName
    },
    name
  }
}

const processGranularElementDeclaration = (declaration, initializer, sourceFile) => {
  if (!ts.isIdentifier(declaration.name) || !initializer) return null

  const name = /^lumen(.+)ElementConfig$/.exec(declaration.name.text)?.[1]

  return processElementConfig(name, initializer, declaration, sourceFile)
}

const processElementConfigCollection = (declaration, initializer, entries, sourceFile) => {
  if (
    !ts.isIdentifier(declaration.name) ||
    !['chartElementConfigs', 'elementConfigs'].includes(declaration.name.text) ||
    !initializer ||
    !ts.isObjectLiteralExpression(initializer)
  )
    return

  for (const property of initializer.properties) {
    if (!ts.isPropertyAssignment(property)) continue

    const result = processElementConfig(propertyName(property, sourceFile), property.initializer, property, sourceFile)

    if (result) entries.set(result.name, result.config)
  }
}

const processElementStatement = (statement, entries, sourceFile) => {
  if (!ts.isVariableStatement(statement)) return

  for (const declaration of statement.declarationList.declarations) {
    const initializer = declaration.initializer && unwrapExpression(declaration.initializer)

    const granularResult = processGranularElementDeclaration(declaration, initializer, sourceFile)

    if (granularResult) {
      entries.set(granularResult.name, granularResult.config)

      continue
    }

    processElementConfigCollection(declaration, initializer, entries, sourceFile)
  }
}

const parseElementComponents = (source, componentNames) => {
  const sourceFile = ts.createSourceFile('define.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)

  const entries = new Map()

  for (const statement of sourceFile.statements) {
    processElementStatement(statement, entries, sourceFile)
  }

  return new Map(
    componentNames.map(name => [
      name,
      entries.get(name) ?? {
        attributes: [],
        source: '',
        tagName: `lumen-${toKebab(name)}`
      }
    ])
  )
}

// Documentation data may import generated data modules. Bind only explicitly provided exports;
// a data URL cannot resolve relative files, and unknown imports must fail before evaluation.
const loadDocsData = async (source, modules = new Map()) => {
  const bindImports = context => root => {
    const visit = node => {
      if (!ts.isImportDeclaration(node)) return ts.visitEachChild(node, visit, context)
      if (!ts.isStringLiteral(node.moduleSpecifier)) throw new Error('Invalid documentation data import')
      const clause = node.importClause
      if (
        clause?.isTypeOnly ||
        (clause?.name === undefined &&
          clause?.namedBindings !== undefined &&
          ts.isNamedImports(clause.namedBindings) &&
          clause.namedBindings.elements.every(entry => entry.isTypeOnly))
      )
        return
      const specifier = node.moduleSpecifier.text
      const values = modules.get(specifier)
      if (values === undefined) throw new Error(`Unbound documentation data import: ${specifier}`)
      if (clause === undefined) return
      // A source module keeps its formatter and the constants it closes over together.
      // Only the caller can supply a URL. Never resolve a workspace import from the docs.
      if (values instanceof URL) {
        return ts.factory.updateImportDeclaration(
          node,
          node.modifiers,
          clause,
          ts.factory.createStringLiteral(values.href),
          node.attributes
        )
      }
      const declarations = []
      const bind = (local, exported) => {
        if (!Object.hasOwn(values, exported))
          throw new Error(`Missing documentation export ${exported} from ${specifier}`)
        declarations.push(
          ts.factory.createVariableDeclaration(
            local,
            undefined,
            undefined,
            ts.factory.createCallExpression(
              ts.factory.createPropertyAccessExpression(ts.factory.createIdentifier('JSON'), 'parse'),
              undefined,
              [ts.factory.createStringLiteral(JSON.stringify(values[exported]))]
            )
          )
        )
      }
      if (clause.name !== undefined) bind(clause.name.text, 'default')
      if (clause.namedBindings !== undefined) {
        if (!ts.isNamedImports(clause.namedBindings))
          throw new Error('Namespace documentation data imports are not supported')
        for (const entry of clause.namedBindings.elements) {
          if (!entry.isTypeOnly) bind(entry.name.text, entry.propertyName?.text ?? entry.name.text)
        }
      }
      return ts.factory.createVariableStatement(
        undefined,
        ts.factory.createVariableDeclarationList(declarations, ts.NodeFlags.Const)
      )
    }
    return ts.visitNode(root, visit)
  }
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022
    },
    transformers: { before: [bindImports] }
  }).outputText

  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`

  return import(dataUrl)
}

const componentNamesFromExample = example =>
  [...example.matchAll(/<\/?([A-Z][A-Za-z0-9]*)\b/g)]
    .map(match => match[1])
    .filter((name, index, names) => names.indexOf(name) === index)

const reactStyleValue = value => {
  const properties = value
    .split(';')
    .map(declaration => declaration.trim())
    .filter(Boolean)
    .map(declaration => {
      const separator = declaration.indexOf(':')

      if (separator === -1) return ''

      const property = declaration
        .slice(0, separator)
        .trim()
        .replaceAll(/-([a-z])/g, (_, letter) => letter.toUpperCase())

      const propertyValue = declaration.slice(separator + 1).trim()

      return `${property}: '${propertyValue.replaceAll("'", "\\'")}'`
    })
    .filter(Boolean)

  return `style={{ ${properties.join(', ')} }}`
}

const toReactExample = example =>
  example
    .replaceAll(/\bclass=/g, 'className=')
    .replaceAll(/\bfor=/g, 'htmlFor=')
    .replaceAll(/\bdatetime=/g, 'dateTime=')
    .replaceAll(/\binputmode=/g, 'inputMode=')
    .replaceAll(/\bcontenteditable=/g, 'contentEditable=')
    .replaceAll(/\bstroke-width=/g, 'strokeWidth=')
    .replaceAll(/style="([^"]*)"/g, (_, value) => reactStyleValue(value))

// React passes named content as props, never as slot attributes; keep every override free of slot="…".
// Dialog and AlertDialog run useDialog themselves, so their examples pass open and onOpenChange and
// compose the Dialog parts; spreading useDialog props onto them would bypass DialogClose.
const reactExampleOverrides = {
  AlertDialog: `import { useState } from 'react'
import { AlertDialog, Button, DialogBody, DialogClose, DialogFooter, DialogHeader, DialogTitle } from '@santi020k/lumen-react'

export function DeleteProjectDialog() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>Delete project</Button>
      <AlertDialog open={open} onOpenChange={setOpen} aria-labelledby="delete-title" aria-describedby="delete-description">
        <DialogHeader>
          <DialogTitle id="delete-title">Delete this project?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <p id="delete-description">This removes the project and its history for everyone.</p>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button variant="destructive" onClick={() => setOpen(false)}>Delete</Button>
        </DialogFooter>
      </AlertDialog>
    </>
  )
}`,
  Dialog: `import { useState } from 'react'
import { Button, Dialog, DialogBody, DialogClose, DialogFooter, DialogHeader, DialogTitle, Field, Input, Label } from '@santi020k/lumen-react'

export function EditProfileDialog() {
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
            <Input id="profile-name" name="displayName" />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button onClick={() => setOpen(false)}>Save</Button>
        </DialogFooter>
      </Dialog>
    </>
  )
}`,
  DialogForm: `import { useState } from 'react'
import { Button, Dialog, DialogBody, DialogClose, DialogFooter, DialogForm, DialogHeader, DialogTitle, Field, FieldError, Input, Label } from '@santi020k/lumen-react'

// Resolve with field errors to keep the dialog open and show them; resolve with nothing to close it.
async function renameProject(values: FormData) {
  const response = await fetch('/api/project', { body: values, method: 'POST' })

  return response.ok ? undefined : [{ controlId: 'project-name', message: 'That name is taken.', name: 'name' }]
}

export function RenameProjectDialog() {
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
                <DialogHeader>
                  <DialogTitle id="rename-title">Rename project</DialogTitle>
                </DialogHeader>
                <DialogBody>
                  <Field invalid={Boolean(error)}>
                    <Label htmlFor="project-name">Project name</Label>
                    <Input aria-describedby="project-name-error" aria-invalid={Boolean(error)} id="project-name" name="name" required />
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
}`,
  // Drawer and Sheet render a plain <dialog>; useDialog supplies its open state and props.
  Drawer: `import { Button, Drawer, useDialog } from '@santi020k/lumen-react'

export function FiltersDrawer() {
  const drawer = useDialog()

  return (
    <>
      <Button {...drawer.triggerProps} variant="outline">Open filters</Button>
      <Drawer {...drawer.dialogProps} aria-labelledby="filters-title">
        <h2 id="filters-title">Filters</h2>
        <p>Adjust the records shown in this view.</p>
        <Button {...drawer.closeProps} variant="secondary">Close</Button>
      </Drawer>
    </>
  )
}`,
  Sheet: `import { Button, Sheet, useDialog } from '@santi020k/lumen-react'

export function ProjectDetailsSheet() {
  const sheet = useDialog()

  return (
    <>
      <Button {...sheet.triggerProps} variant="outline">Open details</Button>
      <Sheet {...sheet.dialogProps} aria-labelledby="details-title">
        <h2 id="details-title">Project details</h2>
        <p>Review supporting information without leaving the page.</p>
        <Button {...sheet.closeProps} variant="secondary">Close</Button>
      </Sheet>
    </>
  )
}`,
  AppHeader:
    '<AppHeader sticky leading={<SidebarTrigger target="app-nav" />} status={<Badge variant="success">Live</Badge>} actions={<Button>Invite</Button>}><h1>Billing</h1></AppHeader>',
  ContextNavigation:
    '<ContextNavigation context={<>Documentation for <strong>Web</strong></>}><NavigationMenu variant="unstyled" aria-label="Web documentation"><a href="/docs/web" aria-current="page">Overview</a><a href="/docs/components">Components</a></NavigationMenu></ContextNavigation>',
  Hero: '<Hero eyebrow="Open source" title="Build interfaces that ship" description="Accessible primitives for Astro, React, and Web Components." footnote="pnpm add @santi020k/lumen" actions={<ButtonLink href="/docs">Get started</ButtonLink>} />',
  PageHeader:
    '<PageHeader eyebrow="Workspace" title="Projects" description="Track every active project in one place." actions={<Button>New project</Button>} />',
  // The component, not the headless hook: a Label for the Select's id also names its enhanced trigger.
  Select: `import { Field, Label, Select } from '@santi020k/lumen-react'

export function CountrySelect() {
  return (
    <Field>
      <Label htmlFor="country">Country</Label>
      <Select id="country" name="country" options={['United States', 'Canada', 'Mexico']} placeholder="Choose a country" />
    </Field>
  )
}`,
  SectionHeader:
    '<SectionHeader title="Members" count={12} actions={<Button size="sm" variant="secondary">Invite</Button>} />',
  SiteFooter:
    '<SiteFooter brand={<a href="/">Acme</a>} colophon="© 2026 Acme" legal={<a href="/privacy">Privacy</a>}><SiteFooterGroup title="Product" links={[{ label: "Docs", href: "/docs" }, { label: "Pricing", href: "/pricing" }]} /></SiteFooter>',
  SiteHeader:
    '<SiteHeader collapse="sheet" brand={<a href="/">Acme</a>} actions={<ThemeToggle />}><a href="/docs" aria-current="page">Docs</a><a href="/pricing">Pricing</a></SiteHeader>',
  SearchDialogTrigger:
    '<><SiteHeader brand={<a href="/">Acme</a>} actions={<SearchDialogTrigger fallbackHref="/search/" target="site-search" />} /><SearchDialog id="site-search" /></>',
  AmountField: '<AmountField name="amount" locale="es-CO" defaultValue="1234.50" aria-label="Amount COP" />',
  AttachmentPreview:
    '<AttachmentPreview src="/logo.svg" contentType="image/svg+xml" alt="Lumen logo" caption="Logo attachment" actions={<Button type="button">Replace</Button>} />',
  AnimatedPortrait: '<AnimatedPortrait><img src="/portrait.jpg" alt="Portrait of Ana" /></AnimatedPortrait>',
  ButtonLink: '<ButtonLink href="/docs">Read the docs <span aria-hidden="true">→</span></ButtonLink>',
  SecretValue:
    '<SecretValue label="API key" autoHideAfter={30000} loadValue={() => fetch("/api/key").then(response => response.text())} />',
  Combobox:
    '<Combobox label="Framework" list="framework-options" options={["Astro", "React", "Vue"]} placeholder="Search package" />',
  CoverImage: '<CoverImage showBottomGradient><Image src="/cover.jpg" alt="Abstract purple forms" /></CoverImage>',
  ErrorState:
    '<ErrorState actions={<><Button size="sm">Try again</Button><ButtonLink href="/docs" variant="secondary">Open help</ButtonLink></>} description="Check your connection and try again." id="projects-error" reference="REQ-4F82" title="Could not load projects" />',
  Image: '<Image alt="Lumen UI logo" invertOnDark src="/logo.svg" />',
  WorldMap:
    '<WorldMap countries={lumenWorldMapCountries} label="Sample destinations" highlightedCountries={["CO", "JP"]} />',
  ImageComparison:
    '<ImageComparison label="Compare the landscape treatment" beforeLabel="Original" afterLabel="Color adjusted" ratio={1.6} defaultValue={50} before={<Image alt="Original landscape illustration" src="/comparison-before.svg" />} after={<Image alt="Color-adjusted landscape illustration" src="/comparison-after.svg" />} />',
  Parallax:
    '<Parallax clip from={-3} to={3} zoom={1.08}><Image alt="Team planning around a whiteboard" height={800} src="/team.jpg" width={1200} /></Parallax>',
  PhoneInput: '<PhoneInput name="phone" defaultCountryValue="CO" locale="en-US" placeholder="Phone number" />',
  RouteProgress: `import { RouteProgress } from '@santi020k/lumen-react'

// Pass your router's pending-navigation state; the bar completes when it turns false.
export function NavigationProgress({ pending }: { pending: boolean }) {
  return <RouteProgress active={pending} label="Loading page" />
}`,
  SidebarItem:
    '<Sidebar><nav aria-label="Workspace"><SidebarItem href="/inbox" label="Inbox" description="Messages and mentions" badge={12} current icon={<Icon name="inbox" />} /><SidebarItem href="/billing" label="Billing" disabled /></nav></Sidebar>',
  SidebarTrigger: `import { AppHeader, Sidebar, SidebarItem, SidebarTrigger } from '@santi020k/lumen-react'

export function AppShell() {
  return (
    <>
      <AppHeader leading={<SidebarTrigger target="app-nav" />}>Projects</AppHeader>
      <Sidebar aria-label="App" collapse="sheet" id="app-nav">
        <SidebarTrigger action="close" target="app-nav" />
        <nav aria-label="Workspace">
          <SidebarItem current href="/projects" label="Projects" />
          <SidebarItem href="/settings" label="Settings" />
        </nav>
      </Sidebar>
    </>
  )
}`,
  Tabs: `import { Tabs, TabsList, TabsPanel, TabsTrigger } from '@santi020k/lumen-react'

export function SettingsTabs() {
  return (
    <Tabs defaultValue="general">
      <TabsList>
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
      </TabsList>
      <TabsPanel value="general">
        <p>General settings content.</p>
      </TabsPanel>
      <TabsPanel value="security">
        <p>Security settings content.</p>
      </TabsPanel>
    </Tabs>
  )
}`,
  VirtualList: "<VirtualList style={{ height: '16rem' }}><div>Row 1</div><div>Row 2</div></VirtualList>"
}

// Dialog and AlertDialog call useDialog internally, so their React behavior is built in.
const reactHookByComponent = {
  Calendar: 'useCalendar',
  ContextMenu: 'useContextMenu',
  DateRangePicker: 'useDateRangePicker',
  Drawer: 'useDialog',
  DropdownMenu: 'useDropdownMenu',
  Field: 'useFormValidation',
  InputOTP: 'useInputOTP',
  Popover: 'usePopover',
  Resizable: 'useResizable',
  RichTextEditor: 'useRichTextEditor',
  Schedule: 'useSchedule',
  Select: 'useSelect',
  Sheet: 'useDialog',
  Tabs: 'useTabs',
  ThemeBuilder: 'useThemeBuilder',
  // The React ThemeToggle is the button only; useThemeToggle reads, applies and saves the theme.
  ThemeToggle: 'useThemeToggle',
  Toast: 'useToast',
  Tooltip: 'useTooltip'
}

// Elements parts wrap native markup: an <img> or initials for Avatar, a heading inside a title part,
// native buttons for Dialog closes, and native tab and menu markup where no part elements exist.
const elementsExampleOverrides = {
  Avatar:
    '<lumen-avatar><img src="/icon.svg" alt="Lumen"></lumen-avatar><lumen-avatar role="img" aria-label="Ana Ruiz"><span aria-hidden="true">AR</span></lumen-avatar>',
  Card: `<lumen-card>
  <lumen-card-header>
    <lumen-card-title><h2>Starter</h2></lumen-card-title>
    <lumen-card-description>For personal projects.</lumen-card-description>
  </lumen-card-header>
  <lumen-card-content><p>Three projects and community support.</p></lumen-card-content>
  <lumen-card-footer><lumen-button>Choose Starter</lumen-button></lumen-card-footer>
</lumen-card>`,
  Dialog: `<button type="button" data-ui-dialog-trigger="profile-dialog">Edit profile</button>
<lumen-dialog id="profile-dialog" aria-labelledby="profile-title">
  <lumen-dialog-header><lumen-dialog-title><h2 id="profile-title">Edit profile</h2></lumen-dialog-title></lumen-dialog-header>
  <lumen-dialog-body><p>Update how your name appears to teammates.</p></lumen-dialog-body>
  <lumen-dialog-footer><lumen-dialog-close><button type="button">Close</button></lumen-dialog-close></lumen-dialog-footer>
</lumen-dialog>`,
  // The host wraps one native form, which receives the Form classes and the dialog layout.
  DialogForm: `<lumen-button data-ui-dialog-trigger="rename-dialog">Rename project</lumen-button>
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
<script>
  // Call waitUntil before the listener returns. Resolve with field errors to keep the dialog open.
  document.getElementById('rename-form')?.addEventListener('ui:dialog-form-submit', event => {
    event.detail.waitUntil(
      fetch('/api/project', { body: event.detail.values, method: 'POST' }).then(response =>
        response.ok ? undefined : [{ controlId: 'project-name', message: 'That name is taken.', name: 'name' }]
      )
    )
  })
</script>`,
  DropdownMenu:
    '<lumen-dropdown-menu><lumen-button data-ui-trigger>More</lumen-button><div role="menu"><button role="menuitem">Rename</button><button role="menuitem">Duplicate</button></div></lumen-dropdown-menu>',
  Tabs: `<lumen-tabs>
  <div role="tablist" aria-label="Example">
    <button role="tab" aria-selected="true" aria-controls="preview-panel" id="preview-tab">Preview</button>
    <button role="tab" aria-selected="false" aria-controls="code-panel" id="code-tab">Code</button>
  </div>
  <section role="tabpanel" id="preview-panel" aria-labelledby="preview-tab">Preview content</section>
  <section role="tabpanel" id="code-panel" aria-labelledby="code-tab" hidden>Code content</section>
</lumen-tabs>`,
  ButtonLink: '<lumen-button-link variant="primary"><a href="/docs">Read the docs</a></lumen-button-link>',
  AmountField:
    '<lumen-amount-field name="amount" locale="es-CO" default-value="1234.50" aria-label="Amount COP"></lumen-amount-field>',
  CheckboxCard: `<lumen-checkbox-card variant="soft">
  <label>
    <input type="checkbox" name="updates" value="product" aria-labelledby="updates-label" aria-describedby="updates-description">
    <span data-slot="selection-card-content">
      <span data-slot="selection-card-label" id="updates-label">Product updates</span>
      <span data-slot="selection-card-description" id="updates-description">New features and release notes.</span>
    </span>
  </label>
</lumen-checkbox-card>`,
  RadioCard: `<fieldset>
  <legend>Workspace plan</legend>
  <lumen-radio-card>
    <label>
      <input type="radio" name="plan" value="personal" checked aria-labelledby="personal-label">
      <span data-slot="selection-card-content"><span data-slot="selection-card-label" id="personal-label">Personal</span></span>
    </label>
  </lumen-radio-card>
  <lumen-radio-card>
    <label>
      <input type="radio" name="plan" value="team" aria-labelledby="team-label">
      <span data-slot="selection-card-content"><span data-slot="selection-card-label" id="team-label">Team</span></span>
    </label>
  </lumen-radio-card>
</fieldset>`,
  ChangeSummary: `<lumen-change-summary id="review" label="Review changes"></lumen-change-summary>
<script>
  import { defineLumenChangeSummary, LumenChangeSummaryElement } from '@santi020k/lumen-elements/components/dashboard'
  defineLumenChangeSummary()
  const review = document.getElementById('review')
  if (review instanceof LumenChangeSummaryElement) {
    review.items = [
      { id: 'owner', label: 'Owner', before: 'Alice', after: 'Bob', changed: true }
    ]
  }
</script>`,
  DatePicker: `<p id="launch-date-hint">Choose a launch date.</p>
<lumen-date-picker>
  <input class="ui-date-picker ui-date-picker__native" data-ui-date-picker-native type="date" name="launchDate" aria-label="Launch date" aria-describedby="launch-date-hint">
  <div class="ui-date-picker__control" data-ui-date-picker-control hidden>
    <button class="ui-input ui-date-picker ui-date-picker__trigger" data-ui-date-picker-trigger type="button" aria-controls="launch-date-popover" aria-haspopup="dialog" aria-expanded="false"><span data-ui-date-picker-value>Choose a date</span></button>
    <div class="ui-date-picker__popover" data-ui-date-picker-popover id="launch-date-popover" role="dialog" aria-label="Choose a launch date" hidden><lumen-calendar></lumen-calendar></div>
  </div>
</lumen-date-picker>`,
  FilterBar: `<lumen-filter-bar aria-label="Filters">
  <details open><summary>Filters</summary>
    <div class="ui-filter-bar__controls"><lumen-search-field aria-label="Search records"></lumen-search-field></div>
  </details>
  <div class="ui-filter-bar__active"><lumen-button aria-label="Remove status: Active">Status: Active ×</lumen-button></div>
  <p role="status" aria-live="polite" aria-atomic="true">12 matching records</p>
</lumen-filter-bar>`,
  SecretValue: '<lumen-secret-value id="api-key" label="API key" auto-hide-after="30000"></lumen-secret-value>',
  StatusDot: '<lumen-badge variant="success"><lumen-status-dot pulse></lumen-status-dot>Operational</lumen-badge>',
  FormattedNumber:
    '<lumen-formatted-number value="1234.5" format="currency" currency="USD" locale="en-US"></lumen-formatted-number>',
  Meter: '<lumen-meter aria-label="Seats used" value="3" max="5" segments="5"></lumen-meter>',
  StatGroup: `<lumen-stat-group aria-label="Workspace usage" dividers>
  <lumen-stat><lumen-stat-label>Seats</lumen-stat-label><lumen-stat-value>3 of 5</lumen-stat-value></lumen-stat>
  <lumen-stat><lumen-stat-label>Storage</lumen-stat-label><lumen-stat-value>64%</lumen-stat-value></lumen-stat>
</lumen-stat-group>`,
  SwipeCard: `<lumen-swipe-card label="Suggested article" start-label="Skip" end-label="Save" end-tone="brand">
  <h3>Designing for reduced motion</h3>
  <p>How to keep interfaces calm without losing feedback.</p>
</lumen-swipe-card>`,
  CharacterCount: `<lumen-field>
  <lumen-label for="bio">Bio</lumen-label>
  <lumen-textarea id="bio" name="bio"></lumen-textarea>
  <lumen-character-count for="bio" max="160"></lumen-character-count>
</lumen-field>`,
  Timer:
    '<lumen-timer to="2026-12-31T23:59:59Z" format="units" announce="complete" aria-label="Offer ends in"></lumen-timer>',
  SettingsRow: `<lumen-settings-row>
  <div data-slot="settings-row-content">
    <label data-slot="settings-row-label" for="sync" id="sync-label">Sync over cellular</label>
    <p data-slot="settings-row-description" id="sync-description">Uses mobile data when Wi-Fi is unavailable.</p>
  </div>
  <div data-slot="settings-row-control"><lumen-switch id="sync" aria-describedby="sync-description"></lumen-switch></div>
</lumen-settings-row>`,
  HoverCard: `<lumen-hover-card>
  <button data-ui-trigger aria-controls="santiago-card" aria-expanded="false">About Santiago</button>
  <div id="santiago-card" data-ui-panel hidden>Maintainer of Lumen UI.</div>
</lumen-hover-card>`,
  Parallax: `<lumen-parallax clip from="-3" to="3" zoom="1.08">
  <lumen-image>
    <img alt="Team planning around a whiteboard" height="800" src="/team.jpg" width="1200">
  </lumen-image>
</lumen-parallax>`,
  PhoneInput:
    '<lumen-phone-input name="phone" country="CO" locale="en-US" placeholder="Phone number"></lumen-phone-input>',
  SidebarItem: `<lumen-sidebar>
  <nav aria-label="Workspace">
    <lumen-sidebar-item current>
      <a data-slot="sidebar-item-link" href="/inbox">
        <span data-slot="sidebar-item-icon" aria-hidden="true"><lumen-icon name="mail"></lumen-icon></span>
        <span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Inbox</span><span data-slot="sidebar-item-description">Messages and mentions</span></span>
        <span data-slot="sidebar-item-badge"><span class="ui-sr-only"> (</span>12<span class="ui-sr-only">)</span></span>
      </a>
    </lumen-sidebar-item>
    <lumen-sidebar-item disabled>
      <a data-slot="sidebar-item-link" href="/billing"><span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Billing</span></span></a>
    </lumen-sidebar-item>
  </nav>
</lumen-sidebar>`,
  SidebarTrigger: `<lumen-app-header sticky>
  <div data-slot="app-header-leading"><lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger></div>
  <h1>Projects</h1>
</lumen-app-header>
<lumen-sidebar collapse="sheet" id="app-nav">
  <lumen-sidebar-trigger target="app-nav" action="close"></lumen-sidebar-trigger>
  <nav aria-label="Workspace">
    <lumen-sidebar-item current>
      <a data-slot="sidebar-item-link" href="/projects"><span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Projects</span></span></a>
    </lumen-sidebar-item>
  </nav>
</lumen-sidebar>`,
  Hero: `<lumen-hero id="home-hero" layout="split" eyebrow="Open source" heading="Build interfaces that ship" description="Accessible primitives for Astro, React, and Web Components.">
  <div data-slot="hero-actions"><a class="ui-button-link ui-button ui-button--primary" href="/docs">Get started</a></div>
  <div data-slot="hero-footnote"><lumen-install-command command="pnpm add @santi020k/lumen" label="Install Lumen"></lumen-install-command></div>
  <div data-slot="hero-aside"><img src="/hero.png" alt="Dashboard built with Lumen" width="640" height="480"></div>
</lumen-hero>`,
  PageHeader: `<header>
  <lumen-page-header eyebrow="Workspace" heading="Projects" description="Track every active project in one place.">
    <div data-slot="page-header-actions"><lumen-button>New project</lumen-button></div>
  </lumen-page-header>
</header>`,
  SectionHeader: `<lumen-section-header heading="Members" count="12">
  <div data-slot="section-header-actions"><lumen-button variant="secondary" size="sm">Invite</lumen-button></div>
</lumen-section-header>`,
  SiteHeader: `<lumen-site-header nav-label="Main" menu-label="Menu">
  <div data-slot="site-header-brand"><a href="/">Acme</a></div>
  <a href="/docs" aria-current="page">Docs</a>
  <a href="/pricing">Pricing</a>
  <div data-slot="site-header-actions"><lumen-theme-toggle></lumen-theme-toggle></div>
</lumen-site-header>`,
  SiteFooter: `<lumen-site-footer>
  <a data-slot="site-footer-brand" href="/">Acme</a>
  <lumen-site-footer-group heading="Product">
    <ul><li><a href="/docs">Docs</a></li><li><a href="/pricing">Pricing</a></li></ul>
  </lumen-site-footer-group>
  <p data-slot="site-footer-colophon">© 2026 Acme</p>
  <div data-slot="site-footer-legal"><a href="/privacy">Privacy</a></div>
</lumen-site-footer>`,
  AppHeader: `<lumen-app-header sticky>
  <div data-slot="app-header-leading"><lumen-button variant="ghost">Sidebar</lumen-button></div>
  <h1>Billing</h1>
  <div data-slot="app-header-status"><lumen-badge variant="success">Live</lumen-badge></div>
  <div data-slot="app-header-actions"><lumen-button>Invite</lumen-button></div>
</lumen-app-header>`,
  ReorderableList: `<lumen-reorderable-list label="Photos" move-buttons>
  <li data-value="p1" data-label="Photo 1">Photo 1</li>
  <li data-value="p2" data-label="Photo 2">Photo 2</li>
  <li data-value="p3" data-label="Photo 3">Photo 3</li>
</lumen-reorderable-list>`,
  SelectionBar: `<lumen-selection-bar count="3" label-one="{count} photo selected" label-other="{count} photos selected" clear-on-escape>
  <lumen-button size="sm" variant="outline">Download</lumen-button>
  <lumen-button size="sm" variant="destructive">Delete</lumen-button>
</lumen-selection-bar>`,
  HeadingAnchor: '<lumen-heading-anchor><h2 id="install">Install</h2></lumen-heading-anchor>',
  LoadMore:
    '<lumen-load-more target="posts" added-label-one="{count} post added" added-label-other="{count} posts added"></lumen-load-more>',
  PageNav:
    '<lumen-page-nav previous-href="/docs/install/" previous-title="Install" next-href="/docs/theming/" next-title="Theming" position="Part 2 of 5"></lumen-page-nav>',
  RouteProgress: '<lumen-route-progress label="Loading page" delay="150"></lumen-route-progress>',
  InstallCommand:
    '<lumen-install-command command="pnpm add @santi020k/lumen" label="Install Lumen"></lumen-install-command>',
  Terminal:
    '<lumen-terminal terminal-title="Setup" copy lines=\'[{"text":"pnpm add @santi020k/lumen"},{"kind":"output","text":"Done","tone":"success"}]\'></lumen-terminal>',
  FeatureGrid: `<lumen-feature-grid columns="3" variant="card">
  <li data-slot="feature-grid-item">
    <span aria-hidden="true" data-slot="feature-grid-index">01</span>
    <h3 data-slot="feature-grid-title"><a data-slot="feature-grid-link" href="/docs/tokens">Shared tokens</a></h3>
    <p data-slot="feature-grid-description">One token document drives every adapter.</p>
  </li>
  <li data-slot="feature-grid-item">
    <span aria-hidden="true" data-slot="feature-grid-index">02</span>
    <h3 data-slot="feature-grid-title">Accessible by default</h3>
    <p data-slot="feature-grid-description">Keyboard paths, focus states, and semantic markup.</p>
  </li>
</lumen-feature-grid>`,
  Steps: `<lumen-steps layout="rail">
  <li>
    <h3 data-slot="steps-title">Install the package</h3>
    <div data-slot="steps-body"><lumen-install-command command="pnpm add @santi020k/lumen" label="Install Lumen"></lumen-install-command></div>
  </li>
  <li>
    <h3 data-slot="steps-title">Import the styles</h3>
    <div data-slot="steps-body"><p>Load the stylesheet once in your root layout.</p></div>
  </li>
</lumen-steps>`,
  DeviceFrame:
    '<lumen-device-frame device="iphone"><iframe src="/demo" title="Mobile application demo" loading="lazy"></iframe></lumen-device-frame>',

  WorldMap: '<lumen-world-map label="Sample destinations" highlighted-countries=\'["CO", "JP"]\'></lumen-world-map>',
  ImageComparison: `<lumen-image-comparison label="Compare the landscape treatment" before-label="Original" after-label="Color adjusted" ratio="1.6" value="50">
  <img slot="before" alt="Original landscape illustration" src="/comparison-before.svg" width="960" height="600" />
  <img slot="after" alt="Color-adjusted landscape illustration" src="/comparison-after.svg" width="960" height="600" />
</lumen-image-comparison>`,
  ErrorState: `<lumen-error-state id="projects-error" aria-labelledby="projects-error-title">
  <lumen-illustration aria-hidden="true" data-slot="error-state-graphic" variant="error"></lumen-illustration>
  <div data-slot="error-state-content">
    <h2 data-slot="error-state-title" id="projects-error-title">Could not load projects</h2>
    <p data-slot="error-state-description">Check your connection and try again.</p>
    <p data-slot="error-state-reference">Reference: <code>REQ-4F82</code></p>
  </div>
  <div data-slot="error-state-actions">
    <lumen-button size="sm">Try again</lumen-button>
  </div>
</lumen-error-state>`,
  InlineEdit:
    '<lumen-inline-edit label="Project name" name="projectName" value="Atlas" required maxlength="80"></lumen-inline-edit>',
  // An authored <a href> keeps the trigger a working link before upgrade and without JavaScript.
  SearchDialog: `<lumen-search-dialog-trigger target="site-search"><a href="/search/">Search</a></lumen-search-dialog-trigger>
<lumen-search-dialog id="site-search"></lumen-search-dialog>`,
  SearchDialogTrigger: `<lumen-site-header nav-label="Main" menu-label="Menu">
  <div data-slot="site-header-brand"><a href="/">Acme</a></div>
  <div data-slot="site-header-actions">
    <lumen-search-dialog-trigger target="site-search"><a href="/search/">Search</a></lumen-search-dialog-trigger>
  </div>
</lumen-site-header>
<lumen-search-dialog id="site-search"></lumen-search-dialog>`
}

// Multi-line imports stay whole, each collapsed to the one line lumen_get_component and lumen_get_setup print.
const exampleImportStatements = source => {
  const sourceFile = ts.createSourceFile('example.tsx', source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX)

  return sourceFile.statements
    .filter(statement => ts.isImportDeclaration(statement))
    .map(statement => statement.getText(sourceFile).replaceAll(/\s+/gu, ' ').replaceAll(', }', ' }'))
}

const hookImportStatements = (example, hookName) => {
  const statements = exampleImportStatements(example)

  return statements.length > 0 ? statements.join('\n') : `import { ${hookName} } from '@santi020k/lumen-react'`
}

const reactExampleForComponent = (name, hook, fallback) => {
  const override = Reflect.get(reactExampleOverrides, name)

  if (override) return override

  return hook ? hook.code : toReactExample(fallback)
}

const toElementsExample = (example, elementComponents) => {
  let converted = example.replaceAll(/<Form(?=[\s/>])/g, '<form data-ui-form').replaceAll('</Form>', '</form>')

  for (const [name, element] of elementComponents) {
    if (name === 'Form') continue

    converted = converted
      .replaceAll(/<([A-Z][A-Za-z0-9]*)(?=[\s/>])/g, (match, p1) => (p1 === name ? `<${element.tagName}` : match))
      .replaceAll(`</${name}>`, `</${element.tagName}>`)
  }

  converted = converted
    .replaceAll(/<\/?TimelineItem>/g, tag => (tag.startsWith('</') ? '</li>' : '<li>'))
    .replaceAll(/(\s[\w-]+)=\{(-?[0-9]+\.[0-9]+)\}/g, '$1="$2"')
    .replaceAll(/(\s[\w-]+)=\{(-?[0-9]+)\}/g, '$1="$2"')
    .replaceAll(/(\s[\w-]+)=\{true\}/g, '$1')
    .replaceAll(/(\s[\w-]+)=\{false\}/g, '$1="false"')
    .replaceAll(/<([\w-]+)([^<>]*?)\s*\/>/g, '<$1$2></$1>')

  return converted.includes('{') ? '' : converted
}

const getAstroBehavior = (runtimeRequired, runtimeBypass) => {
  if (!runtimeRequired) return

  return {
    ...(runtimeBypass ? { runtimeBypass } : {}),
    mode: 'runtime',
    setup:
      "Mount UIPrimitives once in the application's root layout; do not mount it beside each component." +
      (runtimeBypass ? ` Set ${runtimeBypass} when application code owns the complete interaction behavior.` : '')
  }
}

const getElementsBehavior = (runtimeRequired, name) => ({
  mode: 'registration',
  setup:
    'Call defineLumenElements() once before rendering Lumen custom elements.' +
    (runtimeRequired ? ' Registration includes this component’s interactive behavior.' : '') +
    (name === 'DatePicker'
      ? ' Author the native input, trigger, control and popover children. Place aria-invalid, aria-describedby and aria-errormessage on the input marked data-ui-date-picker-native; the enhancer mirrors them to the visible trigger and observes later input attribute changes. Host ARIA attributes are not forwarded.'
      : '')
})

const getReactBehavior = (hook, reactSource, runtimeRequired) => {
  if (hook) {
    return {
      controller: hook.controller,
      description: hook.description,
      hook: hook.name,
      mode: 'hook',
      options: hook.options,
      setup: `Use ${hook.name} from @santi020k/lumen-react; do not mount Astro UIPrimitives in React.`
    }
  }

  if (runtimeRequired) {
    const builtIn = /\buse[A-Z]\w+\(/.test(reactSource)

    return {
      mode: builtIn ? 'built-in' : 'adapter',
      setup: builtIn
        ? 'Interactive behavior is implemented by the React component; do not mount Astro UIPrimitives.'
        : 'The React component exposes the documented data attributes; app-level state must implement the documented interactive and event behavior. Do not mount Astro UIPrimitives.'
    }
  }
}

const worldMapImport = name =>
  name === 'WorldMap' ? "\nimport { lumenWorldMapCountries } from '@santi020k/lumen-core/world-map-data'" : ''

const frameworkBehavior = ({ framework, hook, name, reactSource, runtimeBypass, runtimeRequired }) => {
  if (framework === 'astro') return getAstroBehavior(runtimeRequired, runtimeBypass)

  if (framework === 'elements') return getElementsBehavior(runtimeRequired, name)

  if (framework === 'react') return getReactBehavior(hook, reactSource, runtimeRequired)
}

const withFallback = (values, fallback) => (values.length > 0 ? values : [fallback])

const propTypeTexts = contract => [contract.propsExtends, ...contract.props.map(prop => prop.type)]

// The texts whose Lumen types a React contract names, in priority order: its props, its parts' props,
// and its hook rows. Each is read in the module that declares it, so private aliases keep their meaning.
const reactTypeSeeds = (name, react, resolver) => {
  const file = resolver.fileOf(name)
  const props = propTypeTexts(react).map(text => ({ file, text }))

  const parts = (react.parts ?? []).flatMap(part => {
    const partFile = resolver.fileOf(part.name) ?? file

    return propTypeTexts(part).map(text => ({ file: partFile, text }))
  })

  const { behavior } = react
  const hookFile = behavior?.mode === 'hook' && behavior.hook ? resolver.fileOf(behavior.hook) : undefined

  const hookRows =
    behavior?.mode === 'hook'
      ? [...(behavior.options ?? []), ...(behavior.controller ?? [])].map(row => ({ file: hookFile, text: row.type }))
      : []

  return [props, parts, hookRows]
}

const buildFrameworkDetails = ({
  astroSource,
  doc,
  element,
  elementComponents,
  hasAstro,
  name,
  parsedAstro,
  react,
  reactHooks,
  runtimeBypass,
  runtimeRequired
}) => {
  const hookName = Reflect.get(reactHookByComponent, name)
  let hook

  if (name !== 'Tabs' && hookName) {
    hook = reactHooks.get(hookName)
  }

  let elementsExample = Reflect.get(elementsExampleOverrides, name) ?? toElementsExample(doc.example, elementComponents)

  if (name === 'ScrollCue') {
    elementsExample = `<lumen-scroll-cue>
  <a href="#projects" aria-label="Continue to projects">
    <span class="ui-scroll-cue__mouse" aria-hidden="true">
      <span class="ui-scroll-cue__wheel"></span>
    </span>
    <span class="ui-scroll-cue__chevron" aria-hidden="true"></span>
    <span class="ui-scroll-cue__label">Explore projects</span>
  </a>
</lumen-scroll-cue>`
  }

  const reactExample = reactExampleForComponent(name, hook, doc.example)
  const astroExampleNames = componentNamesFromExample(doc.example)
  const astroImports = withFallback(astroExampleNames, name)
  const reactExampleNames = componentNamesFromExample(reactExample)
  const reactImportsList = withFallback(reactExampleNames, name)
  const geometryImport = worldMapImport(name)

  // A complete module example declares its own imports, such as useState from react.
  const reactExampleImports = exampleImportStatements(reactExample)

  const derivedReactImports = hook
    ? hookImportStatements(reactExample, hook.name)
    : `import { ${reactImportsList.join(', ')} } from '@santi020k/lumen-react'`

  const reactImports = reactExampleImports.length > 0 ? reactExampleImports.join('\n') : derivedReactImports

  return {
    astro: {
      available: hasAstro,
      behavior: frameworkBehavior({
        framework: 'astro',
        runtimeBypass,
        runtimeRequired
      }),
      example: doc.example,
      importStatement: `import { ${astroImports.join(', ')} } from '@santi020k/lumen-astro'${geometryImport}`,
      language: 'astro',
      packageName: '@santi020k/lumen-astro',
      props: parsedAstro.props,
      propsExtends: parsedAstro.extends,
      source: astroSource,
      styleImport: "import '@santi020k/lumen-astro/styles.css'"
    },
    elements: {
      attributes: [
        ...new Set([
          ...element.attributes,
          ...doc.apiReference.flatMap(row => {
            if (row.frameworks && !row.frameworks.includes('elements')) return []

            const names = row.attribute.split(/[,/]/u).map(attribute => attribute.trim())

            if (!names.some(attribute => /^on[A-Z]/u.test(attribute))) return [row.attribute]

            return names.filter(attribute => !/^on[A-Z]/u.test(attribute) && !attribute.startsWith('ui:'))
          })
        ])
      ],
      available: Boolean(element.source),
      behavior: frameworkBehavior({ framework: 'elements', name, runtimeRequired }),
      example: elementsExample || `<${element.tagName}></${element.tagName}>`,
      importStatement: "import { defineLumenElements } from '@santi020k/lumen-elements/define'",
      language: 'html',
      packageName: '@santi020k/lumen-elements',
      props: [],
      propsExtends: 'HTMLElement attributes',
      registration: 'defineLumenElements()',
      source: element.source,
      styleImport: "import '@santi020k/lumen-elements/styles.css'",
      tagName: name === 'Form' ? 'form' : element.tagName
    },
    react: {
      available: react.available,
      behavior: frameworkBehavior({
        framework: 'react',
        hook,
        reactSource: react.source,
        runtimeRequired
      }),
      example: reactExample,
      importStatement: reactImports + geometryImport,
      language: 'tsx',
      packageName: '@santi020k/lumen-react',
      props: react.props.props,
      propsExtends: react.props.extends,
      source: react.source,
      styleImport: "import '@santi020k/lumen-react/styles.css'"
    }
  }
}

const keywordsForComponent = (doc, collections) =>
  [
    ...new Set(
      [
        doc.name,
        doc.category,
        doc.summary,
        doc.guidance?.when,
        doc.guidance?.distinction,
        ...collections.flatMap(collection => [collection.title, collection.description])
      ]
        .filter(Boolean)
        .flatMap(value => value.toLowerCase().split(/[^a-z0-9]+/))
        .filter(value => value.length > 2)
    )
  ].sort()

const loadWorkspaceFiles = async p => ({
  aiUsage: await readIfExists(p('docs/ai-usage.md')),
  componentsSource: await readIfExists(p('packages/core/src/components.ts')),
  docsSource: await readIfExists(p('apps/docs/src/data/docs.ts')),
  installCommandSource: await readIfExists(p('packages/core/src/install-command.ts')),
  nativeDocsSource: await readIfExists(p('apps/docs/src/data/native-components.ts')),
  arkuiDocsSource: await readIfExists(p('apps/docs/src/data/arkui-components.generated.ts')),
  arkuiReadme: await readFile(p('packages/arkui/README.md'), 'utf8'),
  elementsSource: [
    await readIfExists(p('packages/elements/src/define.ts')),
    // Chart and phone elements load on demand from their own modules.
    await readIfExists(p('packages/elements/src/chart-elements.ts')),
    await readIfExists(p('packages/elements/src/phone-elements.ts')),
    await readIfExists(p('packages/elements/src/editorial-behaviors.ts')),
    await readIfExists(p('packages/elements/src/components/timeline.ts')),
    await readIfExists(p('packages/elements/src/consumer-behaviors.ts')),
    await readIfExists(p('packages/elements/src/components/foundations.ts')),
    await readIfExists(p('packages/elements/src/components/badge.ts')),
    await readIfExists(p('packages/elements/src/components/banner.ts')),
    await readIfExists(p('packages/elements/src/components/button.ts')),
    await readIfExists(p('packages/elements/src/components/button-link.ts')),
    await readIfExists(p('packages/elements/src/components/card.ts')),
    await readIfExists(p('packages/elements/src/components/dialog-form.ts')),
    await readIfExists(p('packages/elements/src/components/field.ts')),
    await readIfExists(p('packages/elements/src/components/inline-edit.ts')),
    await readIfExists(p('packages/elements/src/components/input.ts')),
    await readIfExists(p('packages/elements/src/components/search-dialog.ts')),
    await readIfExists(p('packages/elements/src/components/secret-value.ts')),
    await readIfExists(p('packages/elements/src/components/selection-card.ts')),
    await readIfExists(p('packages/elements/src/components/split-text.ts')),
    await readIfExists(p('packages/elements/src/components/status-display.ts')),
    await readIfExists(p('packages/elements/src/components/status-dot.ts')),
    await readIfExists(p('packages/elements/src/components/timer.ts')),
    await readIfExists(p('packages/elements/src/components/character-count.ts')),
    await readIfExists(p('packages/elements/src/components/settings-row.ts')),
    await readIfExists(p('packages/elements/src/components/sidebar.ts')),
    await readIfExists(p('packages/elements/src/components/sidebar-item.ts')),
    await readIfExists(p('packages/elements/src/components/swipe-card.ts')),
    await readIfExists(p('packages/elements/src/components/headers.ts')),
    await readIfExists(p('packages/elements/src/components/content-lists.ts')),
    await readIfExists(p('packages/elements/src/components/site-chrome.ts')),
    await readIfExists(p('packages/elements/src/components/install-command.ts')),
    await readIfExists(p('packages/elements/src/components/reorderable-list.ts')),
    await readIfExists(p('packages/elements/src/components/selection-bar.ts')),
    await readIfExists(p('packages/elements/src/components/heading-anchor.ts')),
    await readIfExists(p('packages/elements/src/components/load-more.ts')),
    await readIfExists(p('packages/elements/src/components/page-nav.ts')),
    await readIfExists(p('packages/elements/src/components/qr-code.ts')),
    await readIfExists(p('packages/elements/src/components/route-progress.ts')),
    await readIfExists(p('packages/elements/src/components/terminal.ts')),
    await readIfExists(p('packages/elements/src/components/combobox.ts')),
    await readIfExists(p('packages/elements/src/components/device-frame.ts')),
    await readIfExists(p('packages/elements/src/components/image-comparison.ts')),
    await readIfExists(p('packages/elements/src/components/media-viewport.ts')),
    await readIfExists(p('packages/elements/src/components/media-selection.ts')),
    await readIfExists(p('packages/elements/src/components/dots.ts')),
    await readIfExists(p('packages/elements/src/components/dot-effects.ts')),
    await readIfExists(p('packages/elements/src/components/dot-art.ts')),
    await readIfExists(p('packages/elements/src/components/dot-views.ts')),
    await readIfExists(p('packages/elements/src/components/form-layout.ts')),
    await readIfExists(p('packages/elements/src/components/motion-toggle.ts')),
    await readIfExists(p('packages/elements/src/components/voice-recorder.ts')),
    await readIfExists(p('packages/elements/src/components/seat-map.ts')),
    await readIfExists(p('packages/elements/src/components/world-map.ts')),
    await readIfExists(p('packages/elements/src/components/virtual-list.ts')),
    await readIfExists(p('packages/elements/src/components/dashboard.ts')),
    await readIfExists(p('packages/elements/src/components/ai-surfaces.ts')),
    await readIfExists(p('packages/elements/src/components/thread.ts')),
    await readIfExists(p('packages/elements/src/components/visual-interactions.ts')),
    await readIfExists(p('packages/elements/src/components/marquee.ts')),
    await readIfExists(p('packages/elements/src/components/share-links.ts')),
    await readIfExists(p('packages/elements/src/components/testimonial.ts')),
    await readIfExists(p('packages/elements/src/components/text-roll.ts')),
    await readIfExists(p('packages/elements/src/components/scroll-motion.ts')),
    await readIfExists(p('packages/elements/src/components/workspace-panel.ts'))
  ].join('\n'),
  reactSource: [
    await readIfExists(p('packages/react/src/voice-recorder.tsx')),
    await readIfExists(p('packages/react/src/ai-surfaces.tsx')),
    await readIfExists(p('packages/react/src/thread.tsx')),
    await readIfExists(p('packages/react/src/visual-interactions.tsx')),
    await readIfExists(p('packages/react/src/attachments.tsx')),
    await readIfExists(p('packages/react/src/amount-field.tsx')),
    await readIfExists(p('packages/react/src/banner.tsx')),
    await readIfExists(p('packages/react/src/components.tsx')),
    await readIfExists(p('packages/react/src/form-primitives.tsx')),
    await readIfExists(p('packages/react/src/field-error.tsx')),
    await readIfExists(p('packages/react/src/inline-edit.tsx')),
    await readIfExists(p('packages/react/src/search-dialog.tsx')),
    await readIfExists(p('packages/react/src/secret-value.tsx')),
    await readIfExists(p('packages/react/src/sidebar.tsx')),
    await readIfExists(p('packages/react/src/site-header.tsx')),
    await readIfExists(p('packages/react/src/timer.tsx')),
    await readIfExists(p('packages/react/src/character-count.tsx')),
    await readIfExists(p('packages/react/src/swipe-card.tsx')),
    await readIfExists(p('packages/react/src/install-command.tsx')),
    await readIfExists(p('packages/react/src/reorderable-list.tsx')),
    await readIfExists(p('packages/react/src/selection-bar.tsx')),
    await readIfExists(p('packages/react/src/heading-anchor.tsx')),
    await readIfExists(p('packages/react/src/load-more.tsx')),
    await readIfExists(p('packages/react/src/qr-code.tsx')),
    await readIfExists(p('packages/react/src/route-progress.tsx')),
    await readIfExists(p('packages/react/src/terminal.tsx')),
    await readIfExists(p('packages/react/src/selection-card.tsx')),
    await readIfExists(p('packages/react/src/split-text.tsx')),
    await readIfExists(p('packages/react/src/editorial-controls.tsx')),
    await readIfExists(p('packages/react/src/dialog.tsx')),
    await readIfExists(p('packages/react/src/reading-navigation.tsx')),
    await readIfExists(p('packages/react/src/label.tsx')),
    await readIfExists(p('packages/react/src/interval-charts.tsx')),
    await readIfExists(p('packages/react/src/bullet-chart.tsx')),
    await readIfExists(p('packages/react/src/comparison-chart.tsx')),
    await readIfExists(p('packages/react/src/expanded-charts.tsx')),
    await readIfExists(p('packages/react/src/chart-interaction.tsx')),
    await readIfExists(p('packages/react/src/data-table.tsx')),
    await readIfExists(p('packages/react/src/card.tsx')),
    await readIfExists(p('packages/react/src/input.tsx')),
    await readIfExists(p('packages/react/src/server-components.tsx')),
    await readIfExists(p('packages/react/src/device-frame.tsx')),
    await readIfExists(p('packages/react/src/image-comparison.tsx')),
    await readIfExists(p('packages/react/src/media-viewport.tsx')),
    await readIfExists(p('packages/react/src/media-selection.tsx')),
    await readIfExists(p('packages/react/src/dots.tsx')),
    await readIfExists(p('packages/react/src/dot-effects.tsx')),
    await readIfExists(p('packages/react/src/dot-art.tsx')),
    await readIfExists(p('packages/react/src/dot-views.tsx')),
    await readIfExists(p('packages/react/src/form-layout.tsx')),
    await readIfExists(p('packages/react/src/motion-toggle.tsx')),
    await readIfExists(p('packages/react/src/seat-map.tsx')),
    await readIfExists(p('packages/react/src/world-map.tsx')),
    await readIfExists(p('packages/react/src/virtual-list.tsx')),
    await readIfExists(p('packages/react/src/virtual-list-data.tsx')),
    await readIfExists(p('packages/react/src/combobox.tsx')),
    await readIfExists(p('packages/react/src/change-summary.tsx')),
    await readIfExists(p('packages/react/src/dashboard.tsx')),
    await readIfExists(p('packages/react/src/marquee.tsx')),
    await readIfExists(p('packages/react/src/share-links.tsx')),
    await readIfExists(p('packages/react/src/testimonial.tsx')),
    await readIfExists(p('packages/react/src/text-roll.tsx')),
    await readIfExists(p('packages/react/src/scroll-motion.tsx'))
  ].join('\n'),
  readme: await readIfExists(p('README.md')),
  reactPartsSource: await readReactSources(p('packages/react/src')),
  rules: await readIfExists(p('llms.txt')),
  webApiBaseline: await readIfExists(p('registry/web-api-baseline.json')),
  platformTokensSource: await readIfExists(p('tokens/lumen.tokens.json')),
  tokensSource: await readIfExists(p('packages/core/src/tokens.ts'))
})

const loadRegistry = async p => {
  try {
    return JSON.parse(await readFile(p('registry/lumen.registry.json'), 'utf8'))
  } catch {
    return { items: [] }
  }
}

const loadNativeRegistry = async p => JSON.parse(await readFile(p('registry/native-components.json'), 'utf8'))

const mavenCentralInstall = (artifact, version) =>
  `Add mavenCentral() to the application repositories, then add implementation("${artifact}:${version}") to the app module's build.gradle.kts.`

// React Native components that the root entry leaves out, by the subpath that exports them.
const reactNativeSubpaths = new Map([
  ['LumenCountryFlag', '/phone'],
  ['LumenDateField', '/datetime'],
  ['LumenDateRangeField', '/datetime'],
  ['LumenPhoneInput', '/phone'],
  ['LumenPhoneNumberView', '/phone'],
  ['LumenTimeField', '/datetime']
])

const nativePlatformConfigs = {
  compose: {
    adapter: 'compose',
    docsPlatform: 'android',
    importStatement: symbol => `import com.santi020k.lumen.${symbol}`,
    install: ({ compose }) => mavenCentralInstall('com.santi020k:lumen-compose', compose.version),
    setup: 'Wrap application content in LumenTheme and preserve Compose state and navigation.'
  },
  harmonyos: {
    adapter: 'arkUI',
    docsPlatform: 'harmonyos',
    importStatement: symbol => `import { ${symbol} } from '@santi020k/lumen-arkui'`,
    install: ({ arkuiCommand }) =>
      `Install the published pilot with \`${arkuiCommand}\` and check its exports. For preview APIs, pin a matching checkout of https://github.com/santi020k/lumen, add "@santi020k/lumen-arkui": "file:../path/to/lumen/packages/arkui" to the consuming module's oh-package.json5 dependencies, then run ohpm install. Requires HarmonyOS NEXT 5.0 (API 12).`,
    setup:
      'Render one LumenTheme inside a built-in application root container to publish the palette application-wide. The source includes the full phone and tablet catalog and all bundled font families. Keep Pilot maturity until exact-release native build, phone rendering, interaction, and accessibility evidence is recorded and ohpm releases are automated. Use apps/playground-arkui for the SDK 24 native consumer build and shared examples. The API can change in any release.'
  },
  'react-native': {
    adapter: 'reactNative',
    docsPlatform: 'react-native',
    importStatement: symbol =>
      `import { ${symbol} } from '@santi020k/lumen-react-native${reactNativeSubpaths.get(symbol) ?? ''}'`,
    install: (_release, symbol) => {
      const command = 'pnpm add @santi020k/lumen-react-native react-native-svg'

      return reactNativeSubpaths.get(symbol) === '/datetime'
        ? `${command} @react-native-community/datetimepicker@^9.1.0`
        : command
    },
    setup: 'Mount one LumenProvider near the application root. Native adapters do not load CSS or the Astro runtime.'
  },
  swiftui: {
    adapter: 'swiftUI',
    docsPlatform: 'apple',
    importStatement: () => 'import LumenUI',
    install: () =>
      'Add https://github.com/santi020k/lumen-swift with Swift Package Manager, pin an exact or compatible release version, and link the LumenUI product to the application target.',
    setup: 'Apply .lumenTheme(...) near the SwiftUI application root and preserve native environment behavior.'
  }
}

const nativeSourceExtensions = {
  compose: new Set(['.kt']),
  harmonyos: new Set(['.ets']),
  'react-native': new Set(['.ts', '.tsx']),
  swiftui: new Set(['.swift'])
}

const composeAddOn = (moduleName, setup) => {
  const packageName = `com.santi020k:lumen-compose-${moduleName}`

  return {
    install: ({ compose }) => mavenCentralInstall(packageName, compose.version),
    packageName,
    platform: 'compose',
    setup,
    sourcePrefix: `packages/compose/${moduleName}/`
  }
}

const nativeImplementationOverrides = [
  composeAddOn('phone', nativePlatformConfigs.compose.setup),
  composeAddOn('qr', nativePlatformConfigs.compose.setup),
  composeAddOn('wear', 'Wrap wearable content in LumenWearTheme inside the application-owned Wear Material theme.'),
  {
    importStatement: 'import LumenPhone',
    install: () =>
      'Add https://github.com/santi020k/lumen-swift with Swift Package Manager and link the LumenUI and LumenPhone products to the application target. LumenPhone carries the flag images and phone metadata.',
    packageName: 'LumenPhone',
    platform: 'swiftui',
    setup: 'Apply .lumenTheme(...) near the SwiftUI application root. Import LumenPhone where the phone field is used.',
    sourcePrefix: 'packages/swift/Sources/LumenPhone/'
  },
  {
    importStatement: 'import LumenWidgetUI',
    install: () =>
      'Add https://github.com/santi020k/lumen-swift with Swift Package Manager and link the focused LumenWidgetUI product to the widget extension target.',
    packageName: 'LumenWidgetUI',
    platform: 'swiftui',
    setup:
      'Use LumenWidgetUI inside a WidgetKit extension. Keep timelines, App Intents, deep links, widget families, and container backgrounds application-owned.',
    sourcePrefix: 'packages/swift-widget/'
  }
]

const extensionOf = fileName => {
  const index = fileName.lastIndexOf('.')

  return index === -1 ? '' : fileName.slice(index)
}

const escapeRegExp = value => value.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')

const loadNativeSources = async (repoRoot, nativeRegistry) => {
  const sources = {}

  for (const [platform, config] of Object.entries(nativePlatformConfigs)) {
    const adapter = nativeRegistry.adapters[config.adapter]
    const files = {}

    for (const sourceDirectory of [adapter.sourceDirectory, ...(adapter.additionalSourceDirectories ?? [])]) {
      const directory = resolve(repoRoot, sourceDirectory)

      for (const fileName of await readdir(directory)) {
        if (!nativeSourceExtensions[platform].has(extensionOf(fileName))) continue

        const absolutePath = join(directory, fileName)

        files[relative(repoRoot, absolutePath)] = await readFile(absolutePath, 'utf8')
      }
    }

    sources[platform] = files
  }

  return sources
}

const findNativeSourceFile = (sources, platform, symbol) => {
  const escapedSymbol = escapeRegExp(symbol)
  let declarationPattern

  if (platform === 'react-native') {
    declarationPattern = new RegExp(`\\b(?:export\\s+)?(?:class|const|function)\\s+${escapedSymbol}\\b`)
  } else if (platform === 'swiftui') {
    declarationPattern = new RegExp(`\\b(?:class|enum|func|struct)\\s+${escapedSymbol}\\b`)
  } else if (platform === 'harmonyos') {
    declarationPattern = new RegExp(`\\bexport\\s+struct\\s+${escapedSymbol}\\b`)
  } else {
    declarationPattern = new RegExp(
      `\\b(?:fun\\s+(?:<[^>]+>\\s*)?|(?:data\\s+|enum\\s+)?class\\s+|object\\s+)${escapedSymbol}\\b`
    )
  }

  const match = Object.entries(sources[platform]).find(([, source]) => declarationPattern.test(source))

  if (!match) throw new Error(`Missing ${platform} source for native symbol ${symbol}.`)

  return match[0]
}

const nativeRegistryEntry = (nativeRegistry, id) =>
  nativeRegistry.components.find(component => component.id === id) ??
  nativeRegistry.platformComponents.find(component => component.id === id)

const buildNativeImplementation = ({ config, implementation, nativeRegistry, platform, release, sources, symbol }) => {
  const sourceFile = findNativeSourceFile(sources, platform, symbol)

  const implementationOverride = nativeImplementationOverrides.find(
    candidate => candidate.platform === platform && sourceFile.startsWith(candidate.sourcePrefix)
  )

  return {
    api: implementation.api,
    example: implementation.example,
    examples: implementation.examples.map(({ code, description, id, label }) => ({
      code,
      ...(description ? { description } : {}),
      id,
      label
    })),
    exportName: implementation.exportName,
    importStatement: implementationOverride?.importStatement ?? config.importStatement(symbol),
    install: (implementationOverride?.install ?? config.install)(release, symbol),
    language: implementation.language,
    maturity: implementation.maturity,
    packageName: implementationOverride?.packageName ?? nativeRegistry.adapters[config.adapter].package,
    setup: implementationOverride?.setup ?? config.setup,
    sourceFile,
    symbol
  }
}

const buildNativeComponents = async (repoRoot, files, nativeRegistry, release) => {
  const arkuiData = await loadDocsData(files.arkuiDocsSource)
  const docsData = await loadDocsData(
    files.nativeDocsSource,
    new Map([
      ['../../../../registry/native-components.json', { default: nativeRegistry }],
      ['./arkui-components.generated.ts', { arkuiComponentExamples: arkuiData.arkuiComponentExamples }]
    ])
  )
  const sources = await loadNativeSources(repoRoot, nativeRegistry)
  const registryEntries = [...nativeRegistry.components, ...nativeRegistry.platformComponents]

  for (const registryEntry of registryEntries) {
    if (!docsData.nativeComponentDocs.some(doc => doc.slug === registryEntry.id)) {
      throw new Error(`Native registry entry ${registryEntry.id} is missing from native documentation.`)
    }
  }

  const components = docsData.nativeComponentDocs.map(doc => {
    const registryEntry = nativeRegistryEntry(nativeRegistry, doc.slug)

    if (!registryEntry) throw new Error(`Native documentation entry ${doc.slug} is missing from the native registry.`)

    const implementations = {}

    for (const [platform, config] of Object.entries(nativePlatformConfigs)) {
      const implementation = doc.implementations[config.docsPlatform]

      if (!implementation) continue

      const symbol = registryEntry.symbols?.[config.adapter] ?? registryEntry.symbol

      if (!symbol) throw new Error(`Native registry entry ${doc.slug} is missing a ${platform} symbol.`)

      implementations[platform] = buildNativeImplementation({
        config,
        implementation,
        nativeRegistry,
        platform,
        release,
        sources,
        symbol
      })
    }

    return {
      accessibility: doc.accessibility,
      category: doc.category,
      contract: registryEntry.contract,
      guidance: doc.guidance,
      id: doc.slug,
      implementations,
      name: doc.name,
      summary: doc.summary,
      ...(registryEntry.platforms ? { supportedPlatforms: registryEntry.platforms } : {}),
      tier: registryEntry.tier ?? 'platform-specific'
    }
  })

  return { components, sources }
}

const mapRecipesByComponent = registry => {
  const map = new Map()

  for (const item of registry.items ?? []) {
    for (const componentName of item.components ?? []) {
      const list = map.get(componentName) ?? []

      list.push({ name: item.name, type: item.type })

      map.set(componentName, list)
    }
  }

  return map
}

const buildContextData = async (files, registry, names) => {
  const modules = new Map()
  if (files.installCommandSource) {
    const { outputText } = ts.transpileModule(files.installCommandSource, {
      compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 }
    })
    modules.set(
      '@santi020k/lumen-core',
      new URL(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
    )
  }
  const docsData = await loadDocsData(files.docsSource, modules)
  const componentBehavior = parseComponentBehavior(files.componentsSource)
  const missingBehavior = names.filter(name => !componentBehavior.has(name))

  if (missingBehavior.length > 0) {
    throw new Error(`Missing framework behavior metadata for: ${missingBehavior.join(', ')}`)
  }

  return {
    componentBehavior,
    docsByComponent: new Map(docsData.componentDocs.map(doc => [doc.name, doc])),
    docsData,
    elementComponents: parseElementComponents(files.elementsSource, names),
    reactComponents: parseReactComponents(files.reactSource, names),
    reactHooks: new Map(docsData.reactHooksReference.map(hook => [hook.name, hook])),
    reactParts: parseReactParts(files.reactPartsSource, webApiSymbols(files.webApiBaseline, 'react'), names),
    recipesByComponent: mapRecipesByComponent(registry),
    registryComponents: new Map((registry.components ?? []).map(component => [component.name, component]))
  }
}

const getDocDefaults = (name, ctx, registryComponent) =>
  ctx.docsByComponent.get(name) ?? {
    apiReference: [],
    category: registryComponent.category ?? 'Uncategorized',
    example: `<${name} />`,
    name,
    summary: registryComponent.description ?? `${name} component.`
  }

// Dioxus contracts. packages/dioxus/docs/components/*.md documents every registry component in a
// `## Name` section; scripts/lib/dioxus-catalog.mjs is the parser the crate's own generators use.
// LumenTheme, the crate's setup wrapper, is the only section without a registry component; the
// shared setup text below covers it.
const dioxusCrateName = 'lumen-dioxus'
const dioxusImportStatement = 'use lumen_dioxus::prelude::*;'
const dioxusInstall = `cargo add ${dioxusCrateName}`
// The quick start of packages/dioxus/README.md.
const dioxusSetup =
  'Render `LumenStyles` once near the root, wrap the app in `LumenTheme`, and use the components from the prelude.'

const loadDioxusSourceFiles = async (repoRoot, p) => {
  const sources = new Map()

  for (const file of (await rustFiles(p('packages/dioxus/src'))).sort()) {
    for (const name of dioxusComponentNames(await readFile(file, 'utf8'))) {
      if (sources.has(name)) {
        throw new Error(`lumen-dioxus declares ${name} in ${sources.get(name)} and ${relative(repoRoot, file)}.`)
      }

      sources.set(name, relative(repoRoot, file).split('\\').join('/'))
    }
  }

  return sources
}

const dioxusContract = ({ file, group, section, sourceFile }) => {
  const described = describeDioxusSection(section)

  return {
    available: true,
    crate: dioxusCrateName,
    description: described.description,
    docsUrl: dioxusReferenceLink(file, section.name),
    example: presentableDioxusExample(section.example),
    group: group.name,
    importStatement: dioxusImportStatement,
    install: dioxusInstall,
    language: 'rust',
    notes: described.notes,
    props: described.props,
    rendererNotes: described.rendererNotes,
    setup: dioxusSetup,
    ...(sourceFile ? { sourceFile, sourceUrl: `${dioxusRepositoryUrl}/${sourceFile}` } : {})
  }
}

const loadDioxusFeatures = readme => {
  const table = findReferenceTable(parseDioxusReference(readme), 'Feature')

  if (!table) throw new Error('packages/dioxus/README.md must document its features in a "| Feature |" table.')

  return table.rows.map(([name = '', isDefault = '', description = '']) => ({
    default: isDefault.toLowerCase() === 'yes',
    description,
    name: unwrapCodeSpan(name)
  }))
}

/** Reads the crate facts and every documented component's contract; sections without a Rust example are skipped. */
const loadDioxusContracts = async (repoRoot, p) => {
  const docsDirectory = p('packages/dioxus/docs/components')
  const sources = await loadDioxusSourceFiles(repoRoot, p)
  const contracts = new Map()
  const groups = []

  for (const file of (await readdir(docsDirectory)).filter(name => name.endsWith('.md')).sort()) {
    const source = await readFile(join(docsDirectory, file), 'utf8')
    const reference = parseDioxusReference(source)

    const group = {
      docsUrl: `${dioxusReferenceUrl}/${file}`,
      name: file.slice(0, -'.md'.length),
      notes: reference.preamble.map(markdownBlockText),
      title: readDioxusReferenceTitle(source, file)
    }

    groups.push(group)

    for (const section of reference.sections) {
      if (section.example === undefined) continue

      if (contracts.has(section.name)) throw new Error(`${file}: ${section.name} is documented twice.`)

      contracts.set(section.name, dioxusContract({ file, group, section, sourceFile: sources.get(section.name) }))
    }
  }

  const readme = await readFile(p('packages/dioxus/README.md'), 'utf8')

  // dioxusSetup restates the README quick start for every component contract; fail when they drift.
  if (!readme.replaceAll(/\s+/gu, ' ').includes(dioxusSetup.slice(0, -1))) {
    throw new Error(
      'packages/dioxus/README.md no longer contains the quick start that dioxusSetup restates. Update dioxusSetup.'
    )
  }

  const crate = {
    crate: dioxusCrateName,
    docsUrl: `${dioxusRepositoryUrl}/packages/dioxus/README.md`,
    features: loadDioxusFeatures(readme),
    groups,
    version: readCrateVersion(await readFile(p('packages/dioxus/Cargo.toml'), 'utf8'))
  }

  return { contracts, crate }
}

// --- Icon catalog and Lumen 6 removal tables ------------------------------------------------------
// lumen_search_icons and lumen_validate read canonical icon names from the installed packs that
// icons/lumen.icons.json names, and the removal tables `lumen doctor` uses. The tables are parsed
// from packages/lumen/src, so nothing here is copied by hand.

const readPackageVersion = async (entryPath, packageName) => {
  let dir = dirname(entryPath)

  for (let depth = 0; depth < 8; depth += 1) {
    const manifestPath = join(dir, 'package.json')

    if (await exists(manifestPath)) {
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))

      if (manifest.name === packageName) return manifest.version
    }

    const parent = dirname(dir)

    if (parent === dir) break

    dir = parent
  }

  throw new Error(`Could not read the installed ${packageName} version.`)
}

const importInstalledPackage = async (repoRoot, workspacePackage, packageName) => {
  const entryPath = createRequire(join(repoRoot, workspacePackage, 'package.json')).resolve(packageName)

  return {
    module: await import(pathToFileURL(entryPath).href),
    version: await readPackageVersion(entryPath, packageName)
  }
}

const readIconCatalogPacks = async repoRoot => {
  const catalog = JSON.parse(await readFile(join(repoRoot, 'icons/lumen.icons.json'), 'utf8'))
  const packs = Array.isArray(catalog.packs) ? catalog.packs : []
  const lucide = packs.find(pack => pack.source === 'lucide')
  const brand = packs.find(pack => pack.source === 'font-awesome-free-brands')

  if (catalog.schemaVersion !== 2 || lucide?.selection !== 'all' || brand?.selection !== 'all' || !brand.prefix) {
    throw new Error('icons/lumen.icons.json must contain the complete Lucide and brand packs.')
  }

  return { brand, lucide }
}

// Code-unit order, so the snapshot does not depend on the ICU data a Node build ships.
const compareText = (left, right) => {
  if (left === right) return 0

  return left < right ? -1 : 1
}

const sortedRecord = record =>
  Object.fromEntries(Object.entries(record).sort(([left], [right]) => compareText(left, right)))

const buildIconCatalog = async repoRoot => {
  const catalog = await readIconCatalogPacks(repoRoot)
  const lucidePackage = await importInstalledPackage(repoRoot, 'packages/core', '@lucide/icons')

  const brandPackage = await importInstalledPackage(
    repoRoot,
    'packages/icons-brand',
    '@fortawesome/free-brands-svg-icons'
  )

  const lucideEntries = Object.entries(lucidePackage.module.icons)
  const lucideNames = [...new Set(lucideEntries.map(([, icon]) => icon.name))].sort(compareText)
  const lucideNameSet = new Set(lucideNames)
  const brandNames = [...new Set(Object.values(brandPackage.module.fab).map(icon => icon.iconName))].sort(compareText)
  const webAliases = {}

  // lumen-core also resolves each kebab-case export name, such as arrow-down01 for arrow-down-0-1.
  for (const [exportName, icon] of lucideEntries) {
    const key = toKebab(exportName)

    if (!lucideNameSet.has(key) && !Object.hasOwn(webAliases, key)) webAliases[key] = icon.name
  }

  // It also resolves a name Lumen published before Lucide renamed the icon, such as unlink for link-broken.
  for (const { exportName, icon, name } of lucideRenamedIcons(lucidePackage.module.icons)) {
    for (const key of [name, toKebab(exportName)]) {
      if (!lucideNameSet.has(key) && !Object.hasOwn(webAliases, key)) webAliases[key] = icon.name
    }
  }

  return {
    brandNames,
    lucideNames,
    packs: [
      { count: lucideNames.length, id: 'lucide', source: catalog.lucide.source, version: lucidePackage.version },
      {
        count: brandNames.length,
        id: 'brand',
        prefix: catalog.brand.prefix,
        source: catalog.brand.source,
        version: brandPackage.version
      }
    ],
    webAliases: sortedRecord(webAliases)
  }
}

const readTopLevelConstants = (source, fileName) => {
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const constants = new Map()

  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue

    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.initializer) {
        constants.set(declaration.name.text, declaration.initializer)
      }
    }
  }

  return constants
}

const isTableWrapper = expression => {
  if (expression.arguments?.length !== 1) return false

  if (ts.isNewExpression(expression))
    return ts.isIdentifier(expression.expression) && expression.expression.text === 'Set'

  return (
    ts.isCallExpression(expression) &&
    ts.isPropertyAccessExpression(expression.expression) &&
    ts.isIdentifier(expression.expression.expression) &&
    expression.expression.expression.text === 'Object' &&
    expression.expression.name.text === 'freeze'
  )
}

const tablePropertyName = (property, fileName) => {
  if (
    ts.isPropertyAssignment(property) &&
    (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) || ts.isNumericLiteral(property.name))
  ) {
    return property.name.text
  }

  throw new Error(`${fileName}: unsupported table property ${ts.SyntaxKind[property.kind]}.`)
}

// Evaluates the literal subset the removal tables use: strings, booleans, arrays, objects, `new Set`
// and `Object.freeze` wrappers, and references to other top-level constants. Anything else fails.
const evaluateTableLiteral = (node, constants, fileName) => {
  const expression = unwrapExpression(node)
  const evaluate = child => evaluateTableLiteral(child, constants, fileName)

  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) return expression.text

  if (expression.kind === ts.SyntaxKind.TrueKeyword) return true

  if (expression.kind === ts.SyntaxKind.FalseKeyword) return false

  if (ts.isArrayLiteralExpression(expression)) return expression.elements.map(evaluate)

  if (ts.isIdentifier(expression) && constants.has(expression.text)) return evaluate(constants.get(expression.text))

  if ((ts.isNewExpression(expression) || ts.isCallExpression(expression)) && isTableWrapper(expression)) {
    return evaluate(expression.arguments[0])
  }

  if (ts.isObjectLiteralExpression(expression)) {
    return Object.fromEntries(
      expression.properties.map(property => [tablePropertyName(property, fileName), evaluate(property.initializer)])
    )
  }

  throw new Error(`${fileName}: unsupported table syntax ${ts.SyntaxKind[expression.kind]}.`)
}

const readRemovalTables = async repoRoot => {
  const tableReader = async file => {
    const fileName = `packages/lumen/src/${file}`
    const constants = readTopLevelConstants(await readFile(join(repoRoot, fileName), 'utf8'), fileName)

    return name => {
      if (!constants.has(name)) throw new Error(`${fileName} no longer declares ${name}.`)

      return evaluateTableLiteral(constants.get(name), constants, fileName)
    }
  }

  const removals = await tableReader('v6-removals.ts')
  const iconNames = await tableReader('v6-removed-icon-names.ts')

  return {
    coreExports: removals('lumen6RemovedCoreExports'),
    coreModules: removals('lumen6CoreModules'),
    iconExportModules: removals('lumen6IconModules'),
    iconExportRenames: removals('lumen6RenamedIconExports'),
    removedNativeNames: iconNames('lumen6RemovedNativeIconNames'),
    removedWebNames: iconNames('lumen6RemovedIconNames')
  }
}

// Mirrors the invariants in packages/lumen/src/v6-removed-icon-names.test.ts against this catalog.
const assertIconReplacements = (table, label, resolves) => {
  for (const [removed, replacement] of Object.entries(table)) {
    if (resolves(removed)) throw new Error(`Removed ${label} icon name ${removed} still resolves.`)

    if (!resolves(replacement)) {
      throw new Error(`Removed ${label} icon name ${removed} points to ${replacement}, which does not resolve.`)
    }
  }
}

const buildIconSnapshot = (catalog, tables) => {
  const lucide = new Set(catalog.lucideNames)
  const brand = new Set(catalog.brandNames)
  const brandPrefix = `${catalog.packs[1].prefix}:`

  assertIconReplacements(
    tables.removedWebNames,
    'web',
    name => lucide.has(name) || Object.hasOwn(catalog.webAliases, name)
  )

  assertIconReplacements(tables.removedNativeNames, 'native', name =>
    name.startsWith(brandPrefix) ? brand.has(name.slice(brandPrefix.length)) : lucide.has(name)
  )

  // A Lumen 6 replacement that Lucide has since renamed, such as square-split-horizontal, points
  // straight at the icon's current name, so a search finds it.
  const currentNames = table =>
    Object.fromEntries(
      Object.entries(table).map(([removed, replacement]) => [
        removed,
        Object.hasOwn(lucideRenamedIconNames, replacement) ? lucideRenamedIconNames[replacement] : replacement
      ])
    )

  return {
    names: { brand: catalog.brandNames, lucide: catalog.lucideNames },
    packs: catalog.packs,
    removedAliases: { native: currentNames(tables.removedNativeNames), web: currentNames(tables.removedWebNames) },
    webAliases: catalog.webAliases
  }
}

/** True when contract prose names the export directly or through a `prefix*` wildcard. */
const mentionsExport = (text, name) =>
  text
    .split(/[^\w$*]+/u)
    .some(token => token === name || (token.length > 1 && token.endsWith('*') && name.startsWith(token.slice(0, -1))))

const removedExportEntry = (entry, tables, migrationV6) => {
  const separator = entry.indexOf('#')

  if (separator <= 0 || separator === entry.length - 1) {
    throw new Error(`registry/lumen-6-contract.json removedExports entry "${entry}" must be "module#name".`)
  }
  const source = entry.slice(0, separator)
  const name = entry.slice(separator + 1)
  const change = migrationV6.changes.find(candidate => mentionsExport(candidate.currentContract ?? '', name))

  const replacement =
    tables.coreModules.includes(source) && Object.hasOwn(tables.coreExports, name) ? tables.coreExports[name] : null

  // A drop-in replacement from v6-removals.ts wins; otherwise point to the contract's migration text.
  const direct = replacement
    ? {
        importName: replacement.importName,
        ...(replacement.note ? { note: replacement.note } : {}),
        replacement: replacement.replacement,
        replacementModule: replacement.modules.includes(source) ? source : '@santi020k/lumen-core',
        ...(replacement.typeOnly ? { typeOnly: true } : {})
      }
    : null

  // An export with neither a replacement nor a contract change, such as formatLumenV2Migration, keeps
  // the validator's generic suggestion to read lumen_get_migration.
  const guidance = direct ?? (change ? { guidance: change.migration } : {})

  return { ...(change ? { change: change.id } : {}), ...guidance, module: source, name }
}

const buildRemovalsV6 = (tables, migrationV6) => {
  if (!Array.isArray(migrationV6.removedExports)) {
    throw new Error('registry/lumen-6-contract.json must list removedExports.')
  }

  return {
    exports: migrationV6.removedExports.map(entry => removedExportEntry(entry, tables, migrationV6)),
    iconExports: { modules: tables.iconExportModules, renames: tables.iconExportRenames }
  }
}

const main = async () => {
  const repoRoot = await findRepoRoot(scriptDir)
  const p = (...parts) => resolve(repoRoot, ...parts)
  const files = await loadWorkspaceFiles(p)
  const { aiUsage, componentsSource, platformTokensSource, readme, rules, tokensSource } = files
  const packageJson = JSON.parse(await readFile(resolve(scriptDir, '..', 'package.json'), 'utf8'))
  const registry = await loadRegistry(p)
  const nativeRegistry = await loadNativeRegistry(p)
  const releaseManifest = JSON.parse(await readFile(p('registry/release-manifest.json'), 'utf8'))
  const names = parseComponentNames(componentsSource)
  const ctxData = await buildContextData(files, registry, names)

  const { components: nativeComponents, sources: nativeSources } = await buildNativeComponents(
    repoRoot,
    files,
    nativeRegistry,
    { ...releaseManifest.release, arkuiCommand: arkuiRegistryCommand(files.arkuiReadme) }
  )

  const chart = parseVisualizationColors(platformTokensSource)
  const colors = parsePlatformColors(platformTokensSource)
  const glass = parseTokenBlock(tokensSource, 'lumenGlass')
  const { spacing, spacingRoles } = parseSpacingTokens(platformTokensSource)
  // Sizes in px at the default 16px root. Fluid roles grow to maxFontSize with their container.
  const typeScale = Object.fromEntries(
    parseTypeScale(JSON.parse(platformTokensSource)).map(role => [
      role.name,
      {
        fontSize: role.fontSize,
        fontWeight: role.fontWeight,
        heading: role.heading,
        lineHeight: role.lineHeight,
        ...(role.fluid ? { maxFontSize: role.fluid.max } : {}),
        use: role.description
      }
    ])
  )

  const semanticTokens = [
    'canvas',
    'surface',
    'surface-muted',
    'surface-strong',
    'line',
    'ink',
    'ink-soft',
    'ink-muted',
    'brand',
    'brand-solid',
    'brand-soft',
    'on-brand',
    'accent',
    'success',
    'warning',
    'danger',
    'on-danger'
  ]

  const astroDir = p('packages/astro/components')

  const astroFiles = new Set(
    (await exists(astroDir)) ? (await readdir(astroDir)).filter(f => f.endsWith('.astro')) : []
  )

  const getAstroProps = async (name, ctx) => {
    const fileName = `${name}.astro`
    const hasAstro = ctx.astroFiles.has(fileName)
    const astroSource = hasAstro ? await readFile(join(ctx.astroDir, fileName), 'utf8') : ''
    const parsed = hasAstro ? parseProps(astroSource) : { extends: null, props: [] }

    return { astroSource, hasAstro, parsed }
  }

  const getComponentDataDefaults = (doc, registryComponent, recipes) => ({
    contract: registryComponent.contract ?? null,
    dependencies: registryComponent.dependencies ?? [],
    files: registryComponent.files ?? [],
    guidance: doc.guidance ?? null,
    keyboardInteractions: doc.keyboardInteractions ?? [],
    recipes: recipes ?? [],
    runtimeEvents: doc.runtimeEvents ?? []
  })

  const buildComponentData = async (name, ctx) => {
    const { astroSource, hasAstro, parsed } = await getAstroProps(name, ctx)
    const kebab = toKebab(name)
    const registryComponent = ctx.registryComponents.get(name) ?? {}
    const doc = getDocDefaults(name, ctx, registryComponent)
    const behavior = ctx.componentBehavior.get(name)
    const collections = ctx.docsData.componentCollections.filter(collection => collection.names.includes(name))

    const defaults = getComponentDataDefaults(doc, registryComponent, ctx.recipesByComponent.get(name))

    const frameworkDetails = buildFrameworkDetails({
      astroSource,
      doc,
      element: ctx.elementComponents.get(name),
      elementComponents: ctx.elementComponents,
      hasAstro,
      name,
      parsedAstro: parsed,
      react: ctx.reactComponents.get(name),
      reactHooks: ctx.reactHooks,
      reactSource: ctx.files.reactSource,
      runtimeBypass: behavior?.astroRuntimeBypass,
      runtimeRequired: behavior?.astro === 'ui-primitives'
    })

    const reactParts = ctx.reactParts.get(name)

    if (reactParts) frameworkDetails.react = { ...frameworkDetails.react, parts: reactParts }

    const reactTypes = ctx.reactTypes.resolve(...reactTypeSeeds(name, frameworkDetails.react, ctx.reactTypes))

    if (Object.keys(reactTypes).length > 0) frameworkDetails.react = { ...frameworkDetails.react, types: reactTypes }

    return {
      apiReference: doc.apiReference,
      astroSource,
      category: doc.category,
      collections: collections.map(collection => collection.title),
      contract: defaults.contract,
      dependencies: defaults.dependencies,
      description: doc.summary,
      behavior,
      files: defaults.files,
      frameworkDetails,
      frameworks: {
        astro: hasAstro,
        elements: frameworkDetails.elements.available,
        react: frameworkDetails.react.available
      },
      guidance: defaults.guidance,
      kebab,
      keyboardInteractions: defaults.keyboardInteractions,
      keywords: keywordsForComponent(doc, collections),
      name,
      props: parsed.props,
      propsExtends: parsed.extends,
      recipes: defaults.recipes,
      runtimeEvents: defaults.runtimeEvents
    }
  }

  const components = []

  const ctx = {
    astroDir,
    astroFiles,
    files,
    names,
    reactTypes: await buildReactTypeResolver(repoRoot),
    ...ctxData
  }

  for (const name of names) {
    components.push(await buildComponentData(name, ctx))
  }

  // Dioxus contracts join each component last, so they enter its manifest fingerprint. Notes shared by
  // a whole reference file stay in the crate facts, which enter the catalog hash.
  const dioxus = await loadDioxusContracts(repoRoot, p)

  const undocumented = []

  for (const component of components) {
    const contract = dioxus.contracts.get(component.name)

    if (contract) component.dioxus = contract
    else undocumented.push(component.name)
  }

  if (undocumented.length > 0) {
    throw new Error(
      `packages/dioxus/docs/components has no example section for ${undocumented.join(', ')}. Document each registry component so lumen_get_component can serve its Dioxus contract.`
    )
  }

  const componentMap = new Map(components.map(component => [component.name, component]))

  const recipes = await Promise.all(
    (registry.items ?? [])
      .filter(item => item.type === 'recipe' || item.type === 'component-set')
      .map(async item => {
        const recipeComponents = (item.components ?? []).map(name => componentMap.get(name)).filter(Boolean)

        const categories = [...new Set(recipeComponents.map(component => component.category))].sort()

        const examples = Object.fromEntries(
          (
            await Promise.all(
              ['astro', 'react', 'elements'].map(async framework => {
                const extension = { astro: 'astro', elements: 'html', react: 'tsx' }[framework]
                const example = await readIfExists(
                  join(
                    repoRoot,
                    'packages/lumen/templates',
                    framework,
                    item.name,
                    'src/lumen',
                    `${item.name}.${extension}`
                  )
                )

                return [framework, example]
              })
            )
          ).filter(([, source]) => source)
        )

        const frameworks = Object.keys(examples)

        return {
          ...item,
          categories,
          examples,
          ...(frameworks.length > 0 ? { frameworks } : {}),
          description:
            item.type === 'component-set'
              ? 'The complete Lumen component catalog and shared runtime foundation.'
              : (item.description ??
                `${/^[aeiou]/i.test(item.name) ? 'An' : 'A'} ${item.name.replaceAll('-', ' ')} composition using ${recipeComponents.map(component => component.name).join(', ')}.`),
          install: {
            astro: `lumen add ${item.name} --target astro`,
            elements: `lumen add ${item.name} --target elements`,
            react: `lumen add ${item.name} --target react`
          }
        }
      })
  )

  const migrationV6 = JSON.parse(await readFile(join(repoRoot, 'registry/lumen-6-contract.json'), 'utf8'))
  const migrationV7 = JSON.parse(await readFile(join(repoRoot, 'registry/lumen-7-contract.json'), 'utf8'))
  const docs = { aiUsage, readme }

  // Icon catalog and Lumen 6 removal tables for lumen_search_icons and lumen_validate.
  const removalTables = await readRemovalTables(repoRoot)
  const icons = buildIconSnapshot(await buildIconCatalog(repoRoot), removalTables)
  const removalsV6 = buildRemovalsV6(removalTables, migrationV6)

  // Lumen 6 core presets and optional stylesheet themes for lumen_get_tokens (themes-setup-data.mjs).
  const themes = await buildThemes({
    fontCatalog: JSON.parse(await readFile(p('fonts/lumen.fonts.json'), 'utf8')),
    repoRoot,
    tokenDocument: JSON.parse(platformTokensSource)
  })

  const tokens = {
    presets: {
      attribute: 'data-lumen-preset',
      names: ['default', 'glass'],
      schemeAttribute: 'data-lumen-scheme',
      materialPolicy: 'explicit-surfaces'
    },
    chart,
    colors,
    glass,
    semantic: semanticTokens,
    spacing,
    spacingRoles,
    themeAttribute: 'data-theme',
    themes,
    typeScale
  }

  // The release graph includes companions without component records. The ArkUI pilot has
  // separate distribution and remains outside compatibility checks.
  const { release } = releaseManifest
  const swiftManifest = await readFile(p('Package.swift'), 'utf8')
  const swiftProducts = [...swiftManifest.matchAll(/\.library\(name: "([A-Za-z0-9]+)"/g)].map(match => match[1])
  const crates = [release.dioxus, release.gpuiFonts, release.gpuiTheme, release.gpui, release.gpuiCe]
  const packageVersions = Object.fromEntries([
    ...Object.entries(release.npm.packages).map(([name, entry]) => [name, entry.version]),
    ...swiftProducts.map(name => [name, release.swift.tag.slice(1)]),
    ...release.compose.artifacts.map(name => [name, release.compose.version]),
    ...crates.map(entry => [entry.crate, entry.version])
  ])

  // Install and setup facts for lumen_get_setup (themes-setup-data.mjs).
  const setup = await buildSetup({
    components,
    compileSdk: nativeRegistry.adapters.compose.toolchain.compileSdk,
    nativeComponents,
    packageVersions,
    releaseManifest,
    repoRoot
  })

  const catalogHash = createCatalogHash({
    components,
    dioxus: dioxus.crate,
    docs,
    icons,
    migrationV6,
    migrationV7,
    nativeComponents,
    nativeSources,
    recipes,
    releaseManifest,
    removalsV6,
    rules,
    setup,
    tokens
  })

  const catalogManifest = {
    components: Object.fromEntries(
      components.map(component => [
        component.name,
        createHash('sha256').update(JSON.stringify(component)).digest('hex')
      ])
    ),
    nativeComponents: Object.fromEntries(
      nativeComponents.map(component => [
        component.name,
        createHash('sha256')
          .update(
            JSON.stringify({
              component,
              sources: Object.fromEntries(
                Object.entries(component.implementations).map(([platform, implementation]) => [
                  platform,
                  nativeSources[platform][implementation.sourceFile]
                ])
              )
            })
          )
          .digest('hex')
      ])
    ),
    recipes: Object.fromEntries(
      recipes.map(recipe => [recipe.name, createHash('sha256').update(JSON.stringify(recipe)).digest('hex')])
    )
  }

  const payload = {
    catalogManifest,
    components,
    dioxus: dioxus.crate,
    docs,
    icons,
    meta: {
      catalogHash,
      componentCount: components.length,
      nativeComponentCount: nativeComponents.length,
      packages: [
        ...new Set([
          ...(registry.packages ?? [
            '@santi020k/lumen-astro',
            '@santi020k/lumen-react',
            '@santi020k/lumen-elements',
            '@santi020k/lumen-core'
          ]),
          ...Object.values(nativeRegistry.adapters).map(adapter => adapter.package),
          ...nativeComponents.flatMap(component =>
            Object.values(component.implementations).map(implementation => implementation.packageName)
          ),
          ...Object.keys(packageVersions)
        ])
      ],
      packageVersions,
      registryName: registry.name ?? 'lumen',
      registryVersion: registry.version ?? 1,
      schemaVersion: 12,
      serverVersion: packageJson.version
    },
    migrationV6,
    migrationV7,
    nativeComponents,
    nativeSources,
    recipes,
    releaseManifest,
    removalsV6,
    rules,
    setup,
    tokens
  }

  const outDir = resolve(scriptDir, '..', 'data')
  const outPath = join(outDir, 'lumen-data.json')
  const output = `${JSON.stringify(payload, null, 2)}\n`

  await mkdir(outDir, { recursive: true })

  if (process.argv.includes('--check')) {
    const current = await readIfExists(outPath)

    if (current !== output) {
      throw new Error('Lumen MCP snapshot is stale. Run "pnpm --filter @santi020k/lumen-mcp generate".')
    }

    process.stdout.write('lumen-mcp: data/lumen-data.json is current\n')

    return
  }

  const temporaryPath = `${outPath}.${process.pid}.${randomUUID()}.tmp`

  try {
    await writeFile(temporaryPath, output, 'utf8')

    await rename(temporaryPath, outPath)
  } finally {
    await rm(temporaryPath, { force: true })
  }

  process.stdout.write(
    `lumen-mcp: wrote data/lumen-data.json (${components.length} components, ` +
      `${nativeComponents.length} native components, ` +
      `${Object.keys(colors).length} color tokens, ${rules.length} bytes of rules)\n`
  )
}

main().catch(error => {
  process.stderr.write(`${String(error)}\n`)

  process.exitCode = 1
})
