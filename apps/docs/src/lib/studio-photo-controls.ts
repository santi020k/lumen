export const photoControls = [
  { key: 'exposure', label: 'Exposure', min: 0.25, max: 3, initial: 1 },
  { key: 'contrast', label: 'Contrast', min: 0.5, max: 2, initial: 1 },
  { key: 'saturation', label: 'Saturation', min: 0, max: 2, initial: 1 },
  { key: 'brilliance', label: 'Bright centers', min: 0, max: 1, initial: 0 },
  { key: 'bloom', label: 'Bloom', min: 0, max: 1, initial: 0 },
  { key: 'bloomTint', label: 'Bloom tint', min: 0, max: 1, initial: 1 },
  { key: 'cutoff', label: 'Remove shadows', min: 0, max: 1, initial: 0 },
  { key: 'backdrop', label: 'Fade background', min: 0, max: 1, initial: 0 },
  { key: 'tint', label: 'Palette tint', min: 0, max: 1, initial: 0 },
  { key: 'dispersion', label: 'Disperse right', min: 0, max: 1, initial: 0 }
] as const
