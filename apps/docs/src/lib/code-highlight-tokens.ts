import { lumenCodeTokenClassNames, tokenizeLumenCode } from '@santi020k/lumen-core'

/**
 * Builds highlighted code from text nodes and token spans. The source is never parsed as markup,
 * so `<`, `&` and quotes in user code stay literal text.
 */
export const renderCodeTokens = (document: Document, code: string, language: string): DocumentFragment => {
  const fragment = document.createDocumentFragment()

  for (const token of tokenizeLumenCode(code, language)) {
    if (!token.kind) {
      fragment.append(document.createTextNode(token.value))

      continue
    }

    const span = document.createElement('span')

    span.className = lumenCodeTokenClassNames[token.kind]
    span.textContent = token.value
    fragment.append(span)
  }

  return fragment
}
