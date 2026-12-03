import type { LumenIconData, LumenIconNode } from '@santi020k/lumen-core'
import { createElement, type ReactNode } from 'react'

const reactSvgAttributeNames: Record<string, string> = {
  'clip-rule': 'clipRule',
  'fill-rule': 'fillRule',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-width': 'strokeWidth',
  tabindex: 'tabIndex'
}

const toReactSvgAttributes = (attributes: Readonly<Record<string, number | string>>) =>
  Object.fromEntries(Object.entries(attributes).map(([name, value]) => [reactSvgAttributeNames[name] ?? name, value]))

const renderIconNode = ([tagName, attributes, children]: LumenIconNode, index: number): ReactNode =>
  createElement(
    tagName,
    {
      ...toReactSvgAttributes(attributes),
      key: attributes.key ?? index
    },
    children?.map(renderIconNode)
  )

export const renderIconSvg = (icon: LumenIconData, className: string) => {
  const width = ('size' in icon ? icon.size : icon.width) ?? 24
  const height = ('size' in icon ? icon.size : icon.height) ?? 24

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill={icon.style === 'fill' ? 'currentColor' : 'none'}
      focusable="false"
      height="1em"
      stroke={icon.style === 'fill' ? 'none' : 'currentColor'}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={icon.style === 'fill' ? '0' : '2'}
      viewBox={`0 0 ${width} ${height}`}
      width="1em"
      xmlns="http://www.w3.org/2000/svg"
    >
      {icon.node.map(renderIconNode)}
    </svg>
  )
}

/** The classes lumen-core gives catalog artwork: `ui-icon__svg {source}-{name}`, then any hook class. */
const iconSvgClassName = (icon: LumenIconData, className?: string) =>
  ['ui-icon__svg', `${icon.source ?? 'lucide'}-${icon.name ?? 'icon'}`, className].filter(Boolean).join(' ')

/**
 * Renders catalog artwork as a bare decorative `<svg>` with the same classes as `renderLumenIconSvg`
 * in lumen-core, for components whose CSS hook class sizes the `<svg>` itself.
 */
export const renderCatalogIconSvg = (icon: LumenIconData, className?: string) =>
  renderIconSvg(icon, iconSvgClassName(icon, className))
