import ts from 'typescript'

export interface PreviewNode {
  tag: string
  props: Record<string, unknown>
  children: (string | PreviewNode)[]
}

// Compile the repository's static JSX on the server. Examples with hooks, handlers or
// expressions outside this subset keep their original, interactive Astro demonstration.
export const previewTree = (code: string): PreviewNode | undefined => {
  const file = ts.createSourceFile('preview.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const constants = new Map<string, ts.Expression>()
  const literal = (node: ts.Expression, depth = 0): unknown => {
    if (depth > 12) throw new Error('Nested expression')
    if (ts.isStringLiteralLike(node)) return node.text
    if (ts.isNumericLiteral(node)) return Number(node.text)
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false
    if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return literal(node.expression, depth + 1)
    if (ts.isIdentifier(node)) {
      const value = constants.get(node.text)
      if (value) return literal(value, depth + 1)
    }
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(item => literal(item, depth + 1))
    if (ts.isObjectLiteralExpression(node)) {
      const entries = node.properties.map(prop => {
        if (!ts.isPropertyAssignment(prop) || !(ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)))
          throw new Error('Dynamic property')
        return [prop.name.text, literal(prop.initializer, depth + 1)]
      })
      return Object.fromEntries(entries)
    }
    throw new Error('Dynamic expression')
  }
  const parse = (node: ts.Node): PreviewNode => {
    const children: (string | PreviewNode)[] = []
    if (ts.isJsxFragment(node) || ts.isJsxElement(node)) {
      for (const child of node.children) {
        if (ts.isJsxText(child)) {
          const content = child.text.replaceAll(/\s+/gu, ' ')
          if (content.trim()) children.push(content)
        } else if (ts.isJsxExpression(child)) {
          if (!child.expression) continue
          const text = literal(child.expression)
          if (typeof text !== 'string' && typeof text !== 'number') throw new Error('Dynamic content')
          children.push(String(text))
        } else children.push(parse(child))
      }
    }
    if (ts.isJsxFragment(node)) return { tag: '', children, props: {} }
    const opening = ts.isJsxElement(node) ? node.openingElement : node
    if (!ts.isJsxOpeningElement(opening) && !ts.isJsxSelfClosingElement(opening)) throw new Error('Expected JSX')
    const props: Record<string, unknown> = {}
    for (const prop of opening.attributes.properties) {
      if (!ts.isJsxAttribute(prop)) throw new Error('Dynamic attributes')
      const key = prop.name.getText(file)
      if (key.startsWith('on') || ['ref', 'dangerouslySetInnerHTML', '__proto__', 'srcDoc'].includes(key))
        throw new Error('Unsupported attribute')
      const value = prop.initializer
      if (!value) props[key] = true
      else if (ts.isStringLiteral(value)) props[key] = value.text
      else if (ts.isJsxExpression(value) && value.expression) props[key] = literal(value.expression)
      else throw new Error('Dynamic attribute')
    }
    return { tag: opening.tagName.getText(file), props, children }
  }
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue
      const init = declaration.initializer
      if (!ts.isArrowFunction(init)) {
        constants.set(declaration.name.text, init)
        continue
      }
      if (declaration.name.text !== 'Example') continue
      try {
        return parse(ts.isParenthesizedExpression(init.body) ? init.body.expression : init.body)
      } catch {
        return undefined
      }
    }
  }
  return undefined
}
