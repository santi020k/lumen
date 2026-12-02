import { describe, expect, test as it } from 'vitest'

import { type ParityPlatformId, parityAstroSnippet, parityNames, paritySnippets } from './parity-showcase'

const screenCopy = [
  'Release checklist',
  'Confirm the package is ready for review.',
  'Release name',
  'Enter a release name.',
  'Accessibility review complete',
  'Labels, focus order, contrast, and large text were checked.',
  'Release needs attention',
  'Ready for review',
  'Request review'
]

const sources: readonly { code: string; id: ParityPlatformId }[] = [
  { code: parityAstroSnippet, id: 'astro' },
  ...paritySnippets.map(snippet => ({ code: snippet.code, id: snippet.id }))
]

describe('cross-platform parity showcase', () => {
  it('covers every non-Astro platform once, in tab order', () => {
    expect(paritySnippets.map(snippet => snippet.id)).toEqual([
      'react',
      'elements',
      'react-native',
      'swiftui',
      'compose',
      'dioxus'
    ])
  })

  it('renders the same screen copy on every platform', () => {
    const missing = sources.flatMap(source =>
      screenCopy.filter(text => !source.code.includes(text)).map(text => `${source.id}: ${text}`)
    )

    expect(missing).toEqual([])
  })

  it('names only symbols that the matching snippet actually uses', () => {
    const missing = parityNames.flatMap(row =>
      sources.flatMap(source =>
        row.names[source.id]
          .split(' + ')
          .filter(symbol => !source.code.includes(symbol))
          .map(symbol => `${source.id} ${row.piece}: ${symbol}`)
      )
    )

    expect(missing).toEqual([])
  })

  it('lists each piece of the screen once', () => {
    expect(parityNames.map(row => row.piece)).toEqual([
      'Card',
      'Section header',
      'Text field',
      'Checkbox',
      'Alert',
      'Button'
    ])
  })
})
