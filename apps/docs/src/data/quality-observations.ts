export interface QualityObservation {
  component: string
  dimension: 'keyboard'
  environment: string
  revision: string
  summary: string
  path: string
  excerpt: string
}

const preview = {
  environment: 'Local Chrome preview at 390 and 1440 CSS pixels',
  revision: 'f80847c75',
  path: 'docs/archive/lumen-72-workflows.md'
}

export const qualityObservations: readonly QualityObservation[] = [
  {
    component: 'Sidebar',
    dimension: 'keyboard',
    environment: 'Local Chrome preview of Astro, React and Elements at 390 and 900 CSS pixels',
    revision: '3cce8f8db',
    summary: 'Widening from the menu or Close button focused Overview. Widening from Projects kept focus on that link.',
    path: preview.path,
    excerpt: 'Widening to 900 pixels from either button focused Overview.'
  },
  {
    ...preview,
    component: 'Combobox',
    dimension: 'keyboard',
    summary: 'Arrow Down and Enter selected Medellín. Escape restored the selection after a search with no matches.',
    excerpt: 'The form submitted `mde` for Medellín.'
  },
  {
    ...preview,
    component: 'SearchDialog',
    dimension: 'keyboard',
    summary:
      'After a search with no matches, Arrow Down focused the Dialog result for “dialog”. Escape returned focus to the trigger.',
    excerpt: 'Escape returned focus to the search trigger.'
  }
]
