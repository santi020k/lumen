import {
  componentDeprecations,
  deprecatedExportNames,
  deprecatedStylesheets,
  deprecationNotice,
  directAstroModules,
  namedExportModules
} from '../deprecations.js'
import { moduleSourceVisitors, quoteLike } from '../module-sources.js'

/** @typedef {import('../deprecations.js').ComponentDeprecation} ComponentDeprecation */

/** @type {Map<string, Map<string, ComponentDeprecation>>} */
const namedExports = new Map()
/** @type {Map<string, ComponentDeprecation>} */
const wholeModules = new Map()
/** @type {Map<string, ComponentDeprecation>} */
const stylesheets = new Map()

for (const deprecation of componentDeprecations) {
  for (const module of namedExportModules(deprecation)) {
    const names = namedExports.get(module) ?? new Map()

    for (const name of deprecatedExportNames(deprecation, module)) names.set(name, deprecation)

    namedExports.set(module, names)
  }

  for (const module of directAstroModules(deprecation)) wholeModules.set(module, deprecation)
  for (const stylesheet of deprecatedStylesheets(deprecation)) stylesheets.set(stylesheet, deprecation)
}

/** @param {string} specifier */
const withoutQuery = specifier => {
  const query = specifier.indexOf('?')

  return query < 0 ? specifier : specifier.slice(0, query)
}

/** @param {import('estree').Identifier | import('estree').Literal} node */
const moduleExportName = node => (node.type === 'Identifier' ? node.name : String(node.value))

/** @type {import('eslint').Rule.RuleModule} */
export const noDeprecatedImports = {
  create(context) {
    /**
     * @param {import('estree').Node} source
     * @param {string} value
     */
    const checkModule = (source, value) => {
      const path = withoutQuery(value)
      const stylesheet = stylesheets.get(path)

      if (stylesheet?.stylesheetReplacement) {
        const replacement = `${path.slice(0, path.lastIndexOf('/') + 1)}${stylesheet.stylesheetReplacement}${value.slice(path.length)}`

        context.report({
          data: { notice: deprecationNotice, replacement, source: value },
          messageId: 'replacedStylesheet',
          node: source,
          suggest: [
            {
              data: { replacement },
              fix: fixer => fixer.replaceText(source, quoteLike(context.sourceCode.getText(source), replacement)),
              messageId: 'useStylesheet'
            }
          ]
        })

        return
      }

      const deprecation = stylesheet ?? wholeModules.get(path)

      if (deprecation) {
        context.report({
          data: { found: value, notice: deprecationNotice, replacement: deprecation.replacement },
          messageId: 'deprecated',
          node: source
        })
      }
    }

    /**
     * @param {string} module
     * @param {import('estree').Node} node
     * @param {string} imported
     */
    const checkBinding = (module, node, imported) => {
      const deprecation = namedExports.get(module)?.get(imported)

      if (deprecation) {
        context.report({
          data: {
            found: `${imported} from ${module}`,
            notice: deprecationNotice,
            replacement: deprecation.replacement
          },
          messageId: 'deprecated',
          node
        })
      }
    }

    const visitors = moduleSourceVisitors(checkModule)
    const visitImport = visitors.ImportDeclaration
    const visitExport = visitors.ExportNamedDeclaration

    return {
      ...visitors,
      /** @param {import('estree').ExportNamedDeclaration & import('eslint').Rule.NodeParentExtension} node */
      ExportNamedDeclaration(node) {
        visitExport?.(node)

        const module = typeof node.source?.value === 'string' ? withoutQuery(node.source.value) : undefined

        if (module === undefined) return

        for (const specifier of node.specifiers) checkBinding(module, specifier, moduleExportName(specifier.local))
      },
      /** @param {import('estree').ImportDeclaration & import('eslint').Rule.NodeParentExtension} node */
      ImportDeclaration(node) {
        visitImport?.(node)

        if (typeof node.source.value !== 'string') return

        const module = withoutQuery(node.source.value)

        for (const specifier of node.specifiers) {
          if (specifier.type === 'ImportSpecifier')
            checkBinding(module, specifier, moduleExportName(specifier.imported))
        }
      }
    }
  },
  meta: {
    docs: {
      description: 'Warn about Lumen components and stylesheets that are deprecated, and name their replacements.',
      recommended: true,
      url: 'https://github.com/santi020k/lumen/tree/main/packages/eslint-plugin-lumen#lumenno-deprecated-imports'
    },
    hasSuggestions: true,
    messages: {
      deprecated: '{{found}} {{notice}} {{replacement}}',
      replacedStylesheet: "'{{source}}' {{notice}} Import '{{replacement}}' instead.",
      useStylesheet: "Import '{{replacement}}' instead."
    },
    schema: [],
    type: 'suggestion'
  }
}
