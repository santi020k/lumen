import type { LumenIconData, LumenIconNode } from './icon-packs.js'

const svgNamespace = 'http://www.w3.org/2000/svg'

export interface LumenIconSvgOptions {
  /** Classes added after `ui-icon__svg {source}-{name}`, such as a component's CSS hook. */
  className?: string
}

const resolveLumenIconDimensions = (icon: LumenIconData) => {
  if ('size' in icon) {
    const size = icon.size ?? 24

    return { height: size, width: size }
  }

  return {
    height: icon.height ?? 24,
    width: icon.width ?? 24
  }
}

/**
 * The attributes of a catalog `<svg>`: decorative, `1em` square, and drawn in `currentColor`.
 * `renderLumenIconSvg` and `createLumenIconElement` share them, so string and DOM output match.
 */
export const resolveLumenIconSvgAttributes = (
  icon: LumenIconData,
  iconName: string,
  options: LumenIconSvgOptions = {}
): Readonly<Record<string, string>> => {
  const iconStyle = icon.style ?? 'stroke'
  const source = icon.source ?? 'lucide'
  const { height, width } = resolveLumenIconDimensions(icon)

  return {
    'aria-hidden': 'true',
    class: ['ui-icon__svg', `${source}-${iconName}`, options.className].filter(Boolean).join(' '),
    fill: iconStyle === 'fill' ? 'currentColor' : 'none',
    focusable: 'false',
    height: '1em',
    stroke: iconStyle === 'stroke' ? 'currentColor' : 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'stroke-width': iconStyle === 'stroke' ? '2' : '0',
    viewBox: `0 0 ${width} ${height}`,
    width: '1em',
    xmlns: svgNamespace
  }
}

const appendLumenIconNodes = (parent: Element, nodes: readonly LumenIconNode[]): void => {
  for (const [tagName, attributes, children] of nodes) {
    const element = parent.ownerDocument.createElementNS(svgNamespace, tagName)

    // `key` identifies a node for React; it is not an SVG attribute.
    for (const [name, value] of Object.entries(attributes))
      if (name !== 'key') element.setAttribute(name, String(value))

    if (children?.length) appendLumenIconNodes(element, children)

    parent.append(element)
  }
}

const escapeHtmlAttribute = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const renderAttributes = (attributes: Readonly<Record<string, number | string>>) =>
  Object.entries(attributes)
    .map(([name, value]) => `${name}="${escapeHtmlAttribute(String(value))}"`)
    .join(' ')

const renderIconNode = ([tagName, attributes, children]: LumenIconNode): string => {
  const renderedAttributes = renderAttributes(attributes)

  const openingTag = renderedAttributes ? `<${tagName} ${renderedAttributes}` : `<${tagName}`

  if (!children?.length) {
    return `${openingTag} />`
  }

  return `${openingTag}>${children.map(renderIconNode).join('')}</${tagName}>`
}

/**
 * Renders one icon definition as a decorative `<svg>` string, without the catalog. Pass a definition
 * from `@santi020k/lumen-core/icon-data` or from `loadLumenIcon`. `name` sets the `{source}-{name}`
 * class and defaults to the definition's own name.
 */
export const renderLumenIconDataSvg = (icon: LumenIconData, options: LumenIconSvgOptions & { name?: string } = {}) =>
  `<svg ${renderAttributes(resolveLumenIconSvgAttributes(icon, options.name ?? icon.name ?? 'icon', options))}>${icon.node
    .map(renderIconNode)
    .join('')}</svg>`

/**
 * Builds a catalog icon as a decorative `<svg>` with DOM APIs, so client code can draw an icon
 * without parsing HTML or loading the whole catalog. Pass one definition from
 * `@santi020k/lumen-core/icon-data`, such as `ChevronDown`. The element matches the markup of
 * `renderLumenIconSvg`, including its `ui-icon__svg {source}-{name}` classes.
 */
export const createLumenIconElement = (
  document: Document,
  icon: LumenIconData,
  options: LumenIconSvgOptions = {}
): SVGSVGElement => {
  const svg = document.createElementNS(svgNamespace, 'svg')

  // createElementNS already places the element in the SVG namespace.
  for (const [name, value] of Object.entries(resolveLumenIconSvgAttributes(icon, icon.name ?? 'icon', options)))
    if (name !== 'xmlns') svg.setAttribute(name, value)

  appendLumenIconNodes(svg, icon.node)

  return svg
}
