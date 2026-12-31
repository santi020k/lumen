/** Spread these props on Button. Supply the accessible label, icon and behavior at the call site. */
export const lumenButtonPresets = {
  compact: { size: 'sm', variant: 'outline' },
  compactGhost: { size: 'sm', variant: 'ghost' },
  compactSecondary: { size: 'sm', variant: 'secondary' },
  icon: { size: 'icon', variant: 'ghost' },
  iconOutline: { size: 'icon', variant: 'outline' },
  start: { size: 'lg', variant: 'default', shape: 'pill', orbit: true, shine: true, launch: true },
  remix: { size: 'lg', variant: 'soft', orbit: true },
  publish: { size: 'lg', variant: 'default', tone: 'success', shine: true, launch: true },
  discover: { size: 'lg', variant: 'wave', shape: 'pill', shine: true, launch: true }
} as const
