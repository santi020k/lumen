import { chartGuides } from './chart-guides'

export const chartTopics = [
  {
    href: '/docs/web/data-visualization',
    label: 'All charts',
    description: `Choose among ${chartGuides.length} chart types by the question you want to answer.`
  },
  {
    href: '/docs/web/data-visualization/setup',
    label: 'Setup',
    description: 'Install styles and configure Astro, React, or Web Components.'
  },
  {
    href: '/docs/web/data-visualization/gallery',
    label: 'Interactive gallery',
    description: 'Compare the same dataset across three framework renderers.'
  },
  {
    href: '/docs/web/data-visualization/data',
    label: 'Data & formatting',
    description: 'Prepare data, choose domains, and format values without losing meaning.'
  },
  {
    href: '/docs/web/data-visualization/accessibility',
    label: 'Accessibility',
    description: 'Provide readable values, keyboard access, and clear chart descriptions.'
  },
  {
    href: '/docs/web/data-visualization/native',
    label: 'Native charts',
    description: 'Use chart counterparts on React Native, SwiftUI, and Compose.'
  }
] as const
