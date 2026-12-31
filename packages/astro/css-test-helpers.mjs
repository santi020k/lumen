import { readCssNodes, splitCssSelectors } from '../../scripts/lib/css-source.mjs'

/**
 * Match the exact selector, including one in a grouped rule. Only descend into
 * unconditional layers and the media or container query requested by the test.
 * @param {string} css
 * @param {string} selector
 * @param {string} [condition]
 * @returns {string}
 */
export function declarationsFor(css, selector, condition) {
  const declarations = []
  for (const { header, body } of readCssNodes(css)) {
    if (body === null) continue
    if (header.startsWith('@layer ')) declarations.push(declarationsFor(body, selector, condition))
    else if (condition && header === condition) declarations.push(declarationsFor(body, selector))
    else if (!condition && !header.startsWith('@') && splitCssSelectors(header).includes(selector))
      declarations.push(body.trim())
  }
  return declarations.join(' ')
}
