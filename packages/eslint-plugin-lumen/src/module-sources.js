/**
 * @typedef {import('estree').Node} Node
 * @typedef {(source: Node, value: string) => void} SourceCallback
 */

/**
 * The string value of a literal or an expression-free template literal, or undefined for anything computed.
 * @param {Node | null | undefined} node
 * @returns {string | undefined}
 */
export const staticString = node => {
  if (!node) return
  if (node.type === 'Literal') return typeof node.value === 'string' ? node.value : undefined

  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0]?.value.cooked ?? undefined
}

/**
 * Text that replaces a module source with `value`, keeping its quote style.
 * @param {string} raw Source text of the literal.
 * @param {string} value
 */
export const quoteLike = (raw, value) => {
  const quote = raw.charAt(0)

  return `${quote}${value}${quote}`
}

/**
 * ESLint visitors that call `callback` for every module specifier written as a static string: import and export
 * declarations, `import()` and `require()` with a literal argument, and TypeScript `import x = require()`.
 * @param {SourceCallback} callback
 * @returns {import('eslint').Rule.RuleListener}
 */
export const moduleSourceVisitors = callback => {
  /** @param {Node | null | undefined} node */
  const visit = node => {
    const value = staticString(node)

    if (node && value !== undefined) callback(node, value)
  }

  return {
    CallExpression: node => {
      if (node.callee.type === 'Identifier' && node.callee.name === 'require' && node.arguments.length === 1) {
        visit(/** @type {Node} */ (node.arguments[0]))
      }
    },
    ExportAllDeclaration: node => visit(node.source),
    ExportNamedDeclaration: node => visit(node.source),
    ImportDeclaration: node => visit(node.source),
    ImportExpression: node => visit(node.source),
    /** @param {{ moduleReference?: { expression?: Node, type: string } }} node TypeScript-ESLint node. */
    TSImportEqualsDeclaration: node => {
      if (node.moduleReference?.type === 'TSExternalModuleReference') visit(node.moduleReference.expression)
    }
  }
}
