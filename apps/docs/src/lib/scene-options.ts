export const layers = [
  ['icon', 'Icon', 'sparkles'],
  ['badge', 'Badge', 'tag'],
  ['progress', 'Progress', 'activity'],
  ['rating', 'Rating', 'star'],
  ['input', 'Text field', 'text-cursor-input'],
  ['action', 'Button', 'square-mouse-pointer']
] as const
export const animations = [
  ['rise', 'Rise', 'arrow-up'],
  ['spring', 'Spring', 'zap'],
  ['spin', 'Spin', 'rotate-cw'],
  ['zoom', 'Zoom', 'maximize'],
  ['flip', 'Flip', 'repeat'],
  ['fade', 'Fade', 'sun']
] as const
export const effects = [
  ['aurora', 'Aurora'],
  ['mesh', 'Mesh'],
  ['spotlight', 'Spotlight'],
  ['grain', 'Grain']
] as const
export const scenes = [
  {
    id: 'orbit',
    label: 'Orbit',
    title: 'Launch sequence',
    icon: 'rocket',
    swatch: '#8663ff',
    theme: 'aura',
    mode: 'dark',
    animation: 'rise',
    effect: 'aurora',
    layers: ['icon', 'badge', 'progress', 'action'],
    caption: 'In progress',
    action: 'Launch',
    done: 'Launched'
  },
  {
    id: 'bloom',
    label: 'Bloom',
    title: 'How did we do?',
    icon: 'flower-2',
    swatch: '#f680ad',
    theme: 'paper',
    mode: 'light',
    animation: 'spring',
    effect: 'mesh',
    layers: ['icon', 'rating', 'action'],
    caption: 'Feedback',
    action: 'Rate experience',
    done: 'Rated'
  },
  {
    id: 'tide',
    label: 'Tide',
    title: 'Notes to self',
    icon: 'droplet',
    swatch: '#31d2bc',
    theme: 'studio',
    mode: 'dark',
    animation: 'flip',
    effect: 'spotlight',
    layers: ['icon', 'input', 'action'],
    caption: 'Draft',
    action: 'Preview note',
    done: 'Previewed'
  }
] as const
