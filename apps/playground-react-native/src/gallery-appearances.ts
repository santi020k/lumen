export const appearances = {
  Checkbox: ['solid', 'tinted', 'outlined', 'compact', 'rounded', 'circular', 'card', 'descriptive'],
  'Radio group': ['ring', 'solid', 'trailing', 'row', 'tile', 'icon', 'horizontal'],
  Rating: ['stars', 'hearts', 'numbers'],
  'Segmented control': ['compact', 'fill', 'icons'],
  Slider: ['continuous', 'stepped', 'labeled'],
  Tabs: ['track', 'underline', 'pill', 'icons', 'iconLabel', 'badge', 'fill'],
  'Text field': ['outlined', 'filled', 'minimal'],
  Toggle: ['standard', 'compact', 'icon'],
  'Toggle group': ['connected', 'separated', 'pill']
} as const

export type ControlName = keyof typeof appearances

export const hasAppearance = (name: string): name is ControlName => Object.keys(appearances).includes(name)
