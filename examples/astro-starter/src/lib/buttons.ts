// The standalone download supports Lumen 7.1, which predates the shared action presets.
export const buttons = {
  compact: { size: 'sm', variant: 'outline' },
  compactSecondary: { size: 'sm', variant: 'secondary' },
  icon: { size: 'icon', variant: 'ghost' },
  iconOutline: { size: 'icon', variant: 'outline' }
} as const

export const hero = {
  primary: { showArrow: true },
  secondary: { variant: 'secondary' }
} as const

export const links = {
  related: { ...hero.secondary, ...hero.primary }
} as const
