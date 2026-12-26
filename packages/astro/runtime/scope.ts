const isElement = (node: Node): node is Element => node.nodeType === 1
const isHtmlElement = (node: Node): node is HTMLElement =>
  isElement(node) && node.namespaceURI === 'http://www.w3.org/1999/xhtml'

// Use the same ownership boundary for lazy loading, scoped initialization and outside dismissal.
const astroControl = (hook: string, host: string) => ({
  selector: `${hook}:not([data-ui-owner], [data-ui-owner] *, ${host}, ${host} *)`,
  refreshSelector: hook
})

export const amountFieldScope = astroControl('[data-ui-amount-field]', 'lumen-amount-field')
export const comboboxScope = astroControl('[data-ui-combobox]', 'lumen-combobox')
export const numberFieldScope = astroControl('[data-ui-number-field]', 'lumen-number-field')
export const scrollCueScope = astroControl('[data-ui-scroll-cue]', 'lumen-table')
export const shareButtonScope = astroControl('[data-ui-share-native]', 'lumen-share-links')
// A read-only rating needs no behavior, so it doesn't load any.
export const ratingScope = {
  selector: '[data-ui-rating]:not([data-readonly="true"], [data-ui-owner], [data-ui-owner] *)',
  refreshSelector: '[data-ui-rating]'
}
export const transferScope = astroControl('[data-ui-transfer]', 'lumen-transfer')

export const matchesScope = (scope: ParentNode, selector: string): boolean =>
  (isElement(scope) && scope.matches(selector)) || scope.querySelector(selector) !== null

/** Query a controller's root and descendants without reaching into sibling components. */
export function queryScope(scope: ParentNode, selector: string): HTMLElement[]
export function queryScope<T extends keyof HTMLElementTagNameMap>(
  scope: ParentNode,
  selector: string,
  tagName: T
): HTMLElementTagNameMap[T][]
export function queryScope(scope: ParentNode, selector: string, tagName?: keyof HTMLElementTagNameMap): HTMLElement[] {
  const elements = [...scope.querySelectorAll(selector)].filter(isHtmlElement)

  if (isHtmlElement(scope) && scope.matches(selector)) elements.unshift(scope)

  return tagName ? elements.filter(element => element.localName === tagName) : elements
}
