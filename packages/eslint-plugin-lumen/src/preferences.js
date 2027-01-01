// Data behind `lumen/prefer-primitives` and `lumen/prefer-design-tokens`. Keep this file data-only: the Biome
// generator reads it too. Component names match the Astro and React exports; token names match
// packages/core/styles/foundation.css.

/** ARIA role → the Lumen primitive that already implements it. */
export const primitives = {
  alertdialog: 'AlertDialog',
  button: 'Button',
  checkbox: 'Checkbox',
  dialog: 'Dialog',
  link: 'Link',
  meter: 'Meter',
  progressbar: 'Progress',
  radiogroup: 'RadioGroup',
  slider: 'Slider',
  switch: 'Switch',
  tablist: 'Tabs',
  tooltip: 'Tooltip'
}

/** Generic intrinsic elements that are reported when they carry one of the roles above. */
export const genericElements = ['article', 'div', 'li', 'p', 'section', 'span']

// Color roles are examples. The author chooses the role that matches the design.
export const colorProperties = {
  '--ui-color-ink': ['color', 'fill', 'stroke', 'text-decoration-color', 'caret-color'],
  '--ui-color-brand': ['accent-color'],
  '--ui-color-surface': ['background', 'background-color'],
  '--ui-color-line': [
    'border',
    'border-block',
    'border-block-color',
    'border-bottom',
    'border-bottom-color',
    'border-color',
    'border-inline',
    'border-inline-color',
    'border-left',
    'border-left-color',
    'border-right',
    'border-right-color',
    'border-top',
    'border-top-color',
    'column-rule-color',
    'outline',
    'outline-color'
  ]
}

/** CSS color functions that count as hardcoded when the value has no `var()`. */
export const colorFunctions = ['hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'rgb', 'rgba']

/** Spacing tokens and the default literals they stand for, at a 16px root. */
export const spaceTokens = {
  '--ui-space-xs': ['0.25rem', '4px'],
  '--ui-space-sm': ['0.5rem', '8px'],
  '--ui-space-md': ['0.75rem', '12px'],
  '--ui-space-lg': ['1rem', '16px'],
  '--ui-space-xl': ['1.5rem', '24px'],
  '--ui-space-2xl': ['2rem', '32px'],
  '--ui-space-3xl': ['3rem', '48px'],
  '--ui-space-4xl': ['4rem', '64px'],
  '--ui-space-5xl': ['6rem', '96px']
}

/** CSS properties, in kebab case, that take spacing tokens. */
export const spaceProperties = [
  'column-gap',
  'gap',
  'margin',
  'margin-block',
  'margin-block-end',
  'margin-block-start',
  'margin-bottom',
  'margin-inline',
  'margin-inline-end',
  'margin-inline-start',
  'margin-left',
  'margin-right',
  'margin-top',
  'padding',
  'padding-block',
  'padding-block-end',
  'padding-block-start',
  'padding-bottom',
  'padding-inline',
  'padding-inline-end',
  'padding-inline-start',
  'padding-left',
  'padding-right',
  'padding-top',
  'row-gap'
]

/** Radius tokens and the default literals they stand for, at a 16px root. */
export const radiusTokens = {
  '--ui-radius-sm': ['0.375rem', '6px'],
  '--ui-radius': ['0.625rem', '10px'],
  '--ui-radius-lg': ['0.75rem', '12px']
}

/** CSS properties, in kebab case, that take radius tokens. */
export const radiusProperties = [
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'border-end-end-radius',
  'border-end-start-radius',
  'border-radius',
  'border-start-end-radius',
  'border-start-start-radius',
  'border-top-left-radius',
  'border-top-right-radius'
]

/** Shorthand parts that are left alone and never reported on their own. */
export const neutralLengths = ['0', '0px', '0rem', 'auto']
