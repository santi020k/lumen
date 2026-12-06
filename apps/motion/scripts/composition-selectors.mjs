import selectorParser from 'postcss-selector-parser'

// HyperFrames renders compositions in headless Chrome, so pseudo-classes for other engines, such
// as Firefox's `:-moz-meter-sub-optimum`, never match there. jsdom cannot parse them either.
const otherEnginePrefixes = [':-moz-', ':-ms-', ':-o-']

/**
 * The selector jsdom should test to decide whether a rule reaches the composition, or `null` when
 * the rule can never match in Chrome. Pseudo-elements are removed so the element they decorate is
 * tested instead.
 */
export const compositionMatchingSelector = selector => {
  let otherEngine = false

  const matching = selectorParser(selectors => {
    selectors.walkPseudos(pseudo => {
      if (pseudo.value.startsWith('::')) {
        pseudo.remove()
      } else if (otherEnginePrefixes.some(prefix => pseudo.value.startsWith(prefix))) {
        otherEngine = true
      }
    })
  }).processSync(selector)

  return otherEngine ? null : matching || '*'
}
