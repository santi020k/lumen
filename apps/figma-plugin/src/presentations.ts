import type { DesignNode } from './model.js'

// The presentation sets expose their original canonical component as a nested
// instance. Old instances retain their original Figma property IDs.
export const presentationKeys = {
  Button: '36ef06603e70cef37112e2e2354b59ce837bde87',
  Card: '1e21a9e58516679d291b2609408aa1c738866766',
  Dialog: '63563dfaa925dddacb9a3e7ecca680aa4c192fd0'
} as const

export const presentationName = (node: DesignNode) => {
  const key = node.component?.setKey

  if (key === presentationKeys.Button) return 'Button'

  if (key === presentationKeys.Card) return 'Card'

  if (key === presentationKeys.Dialog) return 'Dialog'

  return null
}

export const stackGaps = ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', 'related', 'group', 'section']

const property = (node: DesignNode, name: string) => {
  const raw = node.properties[name]

  return typeof raw === 'string' ? raw.toLowerCase() : ''
}

// v6 sets carry glass on its own Glass axis (False, True, Subtle, Strong). Older instances keep the
// v5 shapes: Glass, Glass subtle and Glass strong Card variants, and a Dialog Surface axis.
const glassAttribute = (value: string, elements: boolean) => {
  if (value === 'glass' || value === 'true') return elements ? ' glass="true"' : ' glass'

  if (value === 'subtle' || value === 'strong') return ` glass="${value}"`

  return ''
}

const cardGlass = (node: DesignNode, variant: string) => {
  if (variant === 'glass') return variant

  if (variant.startsWith('glass ')) return variant.slice(6)

  return property(node, 'Glass')
}

export const cardPresentationAttributes = (node: DesignNode, elements: boolean) => {
  const variant = property(node, 'Variant')
  const density = property(node, 'Density')
  const appearance = ['muted', 'interactive', 'unstyled'].includes(variant)
    ? ` variant="${variant}"`
    : glassAttribute(cardGlass(node, variant), elements)
  const padding = ['compact', 'spacious'].includes(density) ? ` density="${density}"` : ''

  return appearance + padding
}

export const isResponsiveDialog = (node: DesignNode) => property(node, 'Layout') === 'responsive'

// The responsive layout is new in Lumen 6, so older targets keep the centered dialog.
export const dialogPresentationAttributes = (node: DesignNode, elements: boolean, responsive: boolean) => {
  const value = property(node, 'Layout')
  const layout = value === 'fullscreen' || (responsive && value === 'responsive') ? ` layout="${value}"` : ''

  return layout + glassAttribute(property(node, 'Glass') || property(node, 'Surface'), elements)
}
