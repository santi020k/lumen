export const layouts = ['Spread', 'Gallery', 'Panorama', 'Index'] as const
export const densities = ['Tight', 'Regular', 'Airy'] as const
export const elevations = ['Flat', 'Low', 'Raised'] as const
export const motions = ['Off', 'Subtle', 'Lively'] as const
export const formats = ['Brief', 'Astro', 'CSS', 'JSON'] as const

export const scales = [
  { key: 'type', label: 'Title scale', min: 70, max: 140, step: 5, unit: '%' },
  { key: 'width', label: 'Content width', min: 22, max: 60, step: 1, unit: 'rem' },
  { key: 'gap', label: 'Spacing', min: 8, max: 40, step: 2, unit: 'px' },
  { key: 'radius', label: 'Corner radius', min: 0, max: 32, step: 2, unit: 'px' }
] as const

const character = {
  Editorial: 'Use a serif headline with italic emphasis.',
  Swiss: 'Anchor numbered entries with a bold title and rule.',
  Cinematic: 'Center a wide title and keep captions quiet.',
  Industrial: 'Align monospaced details under ruled headings.',
  Boutique: 'Pair light serif type with centered captions.',
  Playful: 'Offset the images and accent the numbers.',
  Utility: 'Use compact type and align key details.'
}

const structure = {
  Spread: 'Lead with one image and stack smaller entries below it on phones.',
  Gallery: 'Give each item equal space and stack the frames on phones.',
  Panorama: 'Pair two images below a wide lead scene. Show full frames on phones.',
  Index: 'Keep each title, time and thumbnail together as the row narrows.'
}

export interface DesignSettings {
  direction: keyof typeof character
  layout: (typeof layouts)[number]
  density: (typeof densities)[number]
  elevation: (typeof elevations)[number]
  motion: (typeof motions)[number]
  type: number
  width: number
  gap: number
  radius: number
}

export const initialDesign: DesignSettings = {
  direction: 'Editorial',
  layout: 'Spread',
  type: 110,
  width: 54,
  gap: 24,
  radius: 4,
  density: 'Regular',
  elevation: 'Flat',
  motion: 'Subtle'
}

export const directions: readonly DesignSettings[] = [
  {
    direction: 'Swiss',
    layout: 'Gallery',
    type: 125,
    width: 56,
    gap: 16,
    radius: 0,
    density: 'Regular',
    elevation: 'Flat',
    motion: 'Subtle'
  },
  initialDesign,
  {
    direction: 'Cinematic',
    layout: 'Panorama',
    type: 85,
    width: 60,
    gap: 14,
    radius: 0,
    density: 'Tight',
    elevation: 'Low',
    motion: 'Lively'
  },
  {
    direction: 'Industrial',
    layout: 'Index',
    type: 85,
    width: 54,
    gap: 12,
    radius: 0,
    density: 'Regular',
    elevation: 'Flat',
    motion: 'Off'
  },
  {
    direction: 'Boutique',
    layout: 'Gallery',
    type: 90,
    width: 46,
    gap: 32,
    radius: 8,
    density: 'Airy',
    elevation: 'Low',
    motion: 'Subtle'
  },
  {
    direction: 'Playful',
    layout: 'Spread',
    type: 120,
    width: 52,
    gap: 20,
    radius: 28,
    density: 'Airy',
    elevation: 'Raised',
    motion: 'Lively'
  },
  {
    direction: 'Utility',
    layout: 'Index',
    type: 70,
    width: 42,
    gap: 8,
    radius: 6,
    density: 'Tight',
    elevation: 'Flat',
    motion: 'Off'
  }
]

interface SettingsSource {
  get(key: string): unknown
}

// Only recognized choices and on-scale numbers can reach a preview style or a shared link.
export const readDesign = (source: SettingsSource): DesignSettings => {
  const base = directions.find(item => item.direction === source.get('direction')) ?? initialDesign
  const settings = {
    ...base,
    layout: layouts.find(value => value === source.get('layout')) ?? base.layout,
    density: densities.find(value => value === source.get('density')) ?? base.density,
    elevation: elevations.find(value => value === source.get('elevation')) ?? base.elevation,
    motion: motions.find(value => value === source.get('motion')) ?? base.motion
  }

  for (const { key, min, max, step } of scales) {
    const input = source.get(key)

    if (typeof input !== 'string' || input.length > 3) continue

    const number = Number(input)

    if (String(number) === input && number >= min && number <= max && (number - min) % step === 0) {
      settings[key] = number
    }
  }

  return settings
}

export const designLink = (location: URL, settings: DesignSettings): string => {
  const url = new URL(location.origin)
  url.pathname = location.pathname

  for (const [key, value] of Object.entries(settings)) {
    if (Object.hasOwn(initialDesign, key)) url.searchParams.set(key, String(value))
  }

  return url.href
}

export const describeDesign = ({ direction, layout }: DesignSettings): string =>
  `${character[direction]} ${structure[layout]}`

const inRem = (pixels: number) => `${pixels / 16}rem`
const shadows = { Flat: 'none', Low: 'var(--ui-shadow-sm)', Raised: 'var(--ui-shadow-lg)' }
const insets = { Tight: 'var(--ui-space-xs)', Regular: 'var(--ui-space-sm)', Airy: 'var(--ui-space-lg)' }
const travel = { Off: '0', Subtle: '-0.125rem', Lively: '-0.375rem' }
const durations = { Off: '0ms', Subtle: '150ms', Lively: '260ms' }

export const journalProperties = (settings: DesignSettings): string => {
  const { direction, layout, type, width, gap, radius, density, elevation, motion } = settings

  return [
    `--journal-mode: journal journal-${direction.toLowerCase()} journal-${layout.toLowerCase()};`,
    `--journal-type: ${type / 100};`,
    `--journal-width: ${width}rem;`,
    `--journal-gap: ${inRem(gap)};`,
    `--journal-radius: ${inRem(radius)};`,
    `--journal-inset: ${insets[density]};`,
    `--journal-shadow: ${shadows[elevation]};`,
    `--journal-lift: ${travel[motion]};`,
    `--journal-duration: ${durations[motion]};`
  ].join('\n  ')
}

export const designBrief = (settings: DesignSettings, task: string, evidence: string): string =>
  `# Web design brief

## Audience and task

${task.trim() || 'Describe the reader and the first decision they need to make.'}

## Existing design

${evidence.trim() || 'Inspect the current page and a related screen. Cite the routes, tokens and controls to keep.'}

## Direction

I propose the ${settings.direction} direction with the ${settings.layout.toLowerCase()} layout.
${describeDesign(settings)}

- Keep the host theme and semantic colors. The direction is a composition choice.
- Set the title scale to ${settings.type}% and cap the reading area at ${settings.width}rem.
- Use ${inRem(settings.gap)} between items, ${settings.density.toLowerCase()} captions and ${inRem(settings.radius)} image corners.
- Use ${settings.elevation.toLowerCase()} elevation. ${settings.motion === 'Off' ? 'Keep images still.' : `Use ${settings.motion.toLowerCase()} movement on hover and focus. Disable it for reduced motion.`}

## Verification

Check the reading and keyboard order at phone and desktop widths. Try long titles,
enlarged text and both color schemes. Record any changes the real content requires.`

export const exportDesign = (
  format: string,
  settings: DesignSettings,
  sources: { markup: string; stylesheet: string; task: string; evidence: string }
): { text: string; filename: string } => {
  if (format === 'JSON')
    return { text: JSON.stringify(settings, Object.keys(initialDesign), 2), filename: 'design.json' }

  if (format === 'CSS' || format === 'Astro') {
    const css = `.field-journal {\n  ${journalProperties(settings)}\n}\n\n${sources.stylesheet.trim()}`

    if (format === 'CSS') return { text: css, filename: 'field-journal.css' }

    return {
      text: `${sources.markup.trim()}\n\n<style is:global>\n${css}\n</style>`,
      filename: 'FieldJournal.astro'
    }
  }

  return { text: designBrief(settings, sources.task, sources.evidence), filename: 'design-brief.md' }
}
