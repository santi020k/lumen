import { expect, test } from 'vitest'
import { legacyStudioPath } from './studio-links.js'

const fromLumen = (path: string) => legacyStudioPath(new URL(path, 'https://lumen.santi020k.com'))

test('only the original Studio route moves, leaving the theme and Lumen component docs in place', () => {
  expect(fromLumen('/dots')).toBe('/studio')
  expect(fromLumen('/dots/')).toBe('/studio')
  expect(fromLumen('/docs/dots')).toBeUndefined()
  expect(fromLumen('/docs/components/dot-field')).toBeUndefined()
  expect(fromLumen('/dots/example')).toBeUndefined()
  expect(fromLumen('/studio')).toBeUndefined()
})

test('the homepage knot opens in Studio and the two gallery links keep their targets', () => {
  expect(fromLumen('/dots#mode=field&pattern=knot')).toBe('/studio#mode=field&pattern=knot')
  expect(fromLumen('/dots#universe')).toBe('/explore#universe')
  expect(fromLumen('/dots#effects')).toBe('/explore#effects')
})

test('shared sequences keep nested escapes, repeated scenes and drawings in the fragment', () => {
  const text = 'mode=text&word=Luz+%26+%E2%98%80'
  const next = '&next=mode%3Dtext%26word%3DC%252B%252B'
  const drawing = `&next=mode%3Ddraw%26cells%3D${'zz'.repeat(1296)}`
  const hash = `#${text}${next}${next}${drawing}`

  expect(fromLumen(`/dots/?ref=docs${hash}`)).toBe(`/studio${hash}`)
})

test('the incoming host, query and fragment cannot choose a different destination site', () => {
  const link = new URL('https://example.org/dots?to=//example.org#//example.org')
  expect(legacyStudioPath(link)).toBe('/studio#//example.org')
})
