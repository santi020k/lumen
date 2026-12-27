import { dotsCatalogByCategory } from './dots-catalog'
import { siteName } from './seo'

/** The pages an agent needs first, in reading order. */
export const dotsLlmsGuides = [
  [
    '/docs',
    'Getting started',
    'Create artwork in Dot Studio, put it on a web page with mountDots, or use the dot components.'
  ],
  ['/docs/studio', 'Dot Studio guide', 'Build scenes, layers and sequences, then save, share or export them.'],
  ['/docs/web', 'Web setup', 'Install @santi020k/lumen-dots, preview a share link and build a scroll-driven scene.'],
  [
    '/docs/frameworks',
    'Frameworks and native apps',
    'Astro, React, Web Components, SwiftUI, Compose and React Native.'
  ],
  ['/docs/recipes', 'Recipes', 'A magnetic wordmark, a background of fireflies and a looping sequence.'],
  ['/docs/api', 'API reference', 'mountDots, bindDotScroll, DotSequence, scene fields, defaults and data attributes.'],
  ['/docs/components', 'Components', 'Every Dot component with a live example and code.'],
  ['/studio', 'Dot Studio', 'Turn type, images, sound and drawings into moving dots and export them.']
] as const

const line = (text: string): string => text.trim().split(/\s+/u).join(' ')

/** The site's llms.txt, built from the registry so new Dot components appear without editing it. */
export const renderDotsLlmsTxt = (site: string | URL): string => {
  const at = (path: string) => new URL(path, site).href

  const sections = [
    `# ${siteName}`,
    '> Interactive dot art for the web: Dot Studio, the @santi020k/lumen-dots runtime and the Dot components in Lumen UI.',
    'Lumen Dots is part of Lumen UI (https://lumen.santi020k.com). Component pages link to the matching Lumen documentation.',
    ['## Guides', ...dotsLlmsGuides.map(([path, label, summary]) => `- [${label}](${at(path)}): ${summary}`)].join(
      '\n'
    ),
    ...dotsCatalogByCategory().map(({ category, entries }) =>
      [
        `## Components: ${line(category)}`,
        ...entries.map(entry => `- [${entry.name}](${at(entry.dotsPath)}): ${line(entry.description)}`)
      ].join('\n')
    ),
    [
      '## Optional',
      '- [Lumen UI llms.txt](https://lumen.santi020k.com/llms.txt): rules for the whole component library.'
    ].join('\n')
  ]

  return `${sections.join('\n\n')}\n`
}
