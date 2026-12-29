/**
 * ButtonLink variants shared by the Astro and React adapters. `outline` matches Button's outline
 * style. An unknown variant, such as a Button-only `destructive` or a value from untyped markup,
 * falls back to the default `primary` style instead of rendering a link with no button styling.
 */
export const lumenButtonLinkVariants = ['primary', 'secondary', 'outline', 'ghost', 'inline', 'unstyled'] as const

export type LumenButtonLinkVariant = (typeof lumenButtonLinkVariants)[number]

const isLumenButtonLinkVariant = (value: unknown): value is LumenButtonLinkVariant =>
  lumenButtonLinkVariants.some(variant => variant === value)

export const normalizeLumenButtonLinkVariant = (value: unknown): LumenButtonLinkVariant =>
  isLumenButtonLinkVariant(value) ? value : 'primary'

/** ButtonLink props shared by Astro and React. Leave destinations and accessible names to the caller. */
export const lumenButtonLinkPresets = {
  forward: { showArrow: true },
  related: { variant: 'secondary', showArrow: true },
  more: { variant: 'inline', showArrow: true },
  external: { newTab: true, showArrow: true },
  externalSecondary: { variant: 'secondary', newTab: true, showArrow: true },
  source: { variant: 'secondary', newTab: true },
  icon: { shape: 'icon', variant: 'ghost' }
} as const
