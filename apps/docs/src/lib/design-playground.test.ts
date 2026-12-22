import { expect, test } from 'vitest'

import {
  designLink,
  directions,
  exportDesign,
  formats,
  initialDesign,
  journalProperties,
  layouts,
  readDesign,
  scales
} from './design-playground'

const page = new URL('https://example.org/guides/design-playground')
const context = { task: 'Find a private event', evidence: 'Internal event archive' }

test('starts with the editorial spread and restores each direction from its name or a shared link', () => {
  expect(initialDesign).toMatchObject({ direction: 'Editorial', layout: 'Spread' })
  expect(readDesign(new URLSearchParams())).toEqual(initialDesign)
  expect(layouts).toEqual(['Spread', 'Gallery', 'Panorama', 'Index'])
  expect(directions.map(item => item.direction)).toEqual([
    'Swiss',
    'Editorial',
    'Cinematic',
    'Industrial',
    'Boutique',
    'Playful',
    'Utility'
  ])

  for (const profile of directions) {
    expect(readDesign(new URLSearchParams({ direction: profile.direction }))).toEqual(profile)
    expect(readDesign(new URL(designLink(page, profile)).searchParams)).toEqual(profile)
  }
})

test('accepts scale boundaries and falls back to the selected direction for invalid values', () => {
  for (const { key, min, max, step } of scales) {
    for (const value of [min, min + step, max]) {
      expect(readDesign(new URLSearchParams({ [key]: String(value) }))[key]).toBe(value)
    }
  }

  const invalid = new URLSearchParams({
    direction: 'Playful',
    layout: 'Index; color: red',
    density: 'constructor',
    motion: 'off',
    elevation: '__proto__',
    type: '111',
    gap: '42',
    width: '3e1',
    radius: '00'
  })

  expect(readDesign(invalid)).toEqual(directions.find(item => item.direction === 'Playful'))
  expect(readDesign({ get: () => '9'.repeat(100_000) })).toEqual(initialDesign)
  expect(readDesign({ get: () => 32 })).toEqual(initialDesign)
})

test('shares only the chosen settings and preserves custom overrides independently of direction', () => {
  const location = new URL('https://example.org//guides/design-playground?task=private&campaign=test#notes')
  const params = new URLSearchParams('direction=Swiss&layout=Index&density=Airy&elevation=Low&motion=Off')
  params.set('task', context.task)
  params.set('evidence', context.evidence)
  params.set('gap', '30')

  const settings = readDesign(params)
  const state = { ...settings, ...context }
  const link = new URL(designLink(location, state))

  expect(link.origin).toBe(location.origin)
  expect(link.pathname).toBe(location.pathname)
  expect(link.hash).toBe('')
  expect([...link.searchParams.keys()].toSorted()).toEqual(Object.keys(initialDesign).toSorted())
  expect(settings).toMatchObject({ layout: 'Index', density: 'Airy', elevation: 'Low', motion: 'Off', gap: 30 })
  expect(readDesign(link.searchParams)).toEqual(settings)
})

test('exports matching Astro and CSS and keeps private context in the Markdown brief alone', () => {
  const sources = {
    ...context,
    markup: '<article class="field-journal"></article>',
    stylesheet: '.field-journal { gap: var(--journal-gap) }'
  }
  const settings = readDesign(new URLSearchParams('direction=Boutique&layout=Index&motion=Off&gap=20'))
  const state = { ...settings, ...context }
  const brief = exportDesign('Brief', state, sources)
  const css = exportDesign('CSS', state, sources)
  const astro = exportDesign('Astro', state, sources)
  const json = exportDesign('JSON', state, sources)

  expect(formats).toEqual(['Brief', 'Astro', 'CSS', 'JSON'])
  expect(brief.filename).toBe('design-brief.md')
  expect(brief.text).toContain(settings.direction)
  expect(css.text).toContain(journalProperties(settings))
  expect(css.text).toContain('--journal-gap: 1.25rem;')
  expect(css.text).toContain('--journal-duration: 0ms;')
  expect(css.text).toContain(sources.stylesheet)
  expect(astro.text).toContain(sources.markup)
  expect(astro.text).toContain(css.text)
  expect(JSON.parse(json.text)).toEqual(settings)

  for (const detail of [sources.task, sources.evidence]) {
    expect(brief.text).toContain(detail)
    for (const output of [css, astro, json]) expect(output.text).not.toContain(detail)
  }
})
