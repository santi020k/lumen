// The standalone download supports Lumen 7.1, which predates lumenButtonPresets.
export const buttons = {
  compact: { size: 'sm', variant: 'outline' },
  compactSecondary: { size: 'sm', variant: 'secondary' },
  icon: { size: 'icon', variant: 'ghost' },
  iconOutline: { size: 'icon', variant: 'outline' }
} as const
