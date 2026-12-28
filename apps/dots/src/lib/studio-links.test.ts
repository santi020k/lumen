import { expect, test } from 'vitest'
import { legacyStudioPath } from './studio-links.js'

const fromLumen = (path: string) => legacyStudioPath(new URL(path, 'https://lumen.santi020k.com'))

test('only the original Studio route moves, leaving the theme and Lumen component docs in place', () => {
  expect(fromLumen('/dots')).toBe('/studio')
  expect(fromLumen('/dots/')).toBe('/studio')
  expect(fromLumen('/docs/dots')).toBeUndefined()
  expect(fromLumen('/docs/dots?mode=field#mode=text')).toBeUndefined()
  expect(fromLumen('/docs/components/dot-field')).toBeUndefined()
  expect(fromLumen('/dots/embed')).toBeUndefined()
  expect(fromLumen('/dots/embed#mode=text&word=Hi')).toBeUndefined()
  expect(fromLumen('/dots/example')).toBeUndefined()
  expect(fromLumen('/dots//')).toBeUndefined()
  expect(fromLumen('/studio')).toBeUndefined()
})

test('the homepage knot opens in Studio and the gallery links keep their targets', () => {
  expect(fromLumen('/dots#mode=field&pattern=knot')).toBe('/studio#mode=field&pattern=knot')
  expect(fromLumen('/dots#universe')).toBe('/explore#universe')
  expect(fromLumen('/dots#charts')).toBe('/explore#charts')
  expect(fromLumen('/dots/#effects')).toBe('/explore#effects')
  expect(fromLumen('/dots?utm_source=mail#universe')).toBe('/explore#universe')
})

test('shared sequences keep nested escapes, repeated scenes and drawings in the fragment', () => {
  const text = 'mode=text&word=Luz+%26+%E2%98%80'
  const next = '&next=mode%3Dtext%26word%3DC%252B%252B'
  const drawing = `&next=mode%3Ddraw%26cells%3D${'zz'.repeat(1296)}`
  const hash = `#${text}${next}${next}${drawing}`

  expect(fromLumen(`/dots/?ref=docs${hash}`)).toBe(`/studio${hash}`)
})

test('a public preset query moves unchanged, even when mode is not the first parameter', () => {
  expect(fromLumen('/dots?mode=field&pattern=knot')).toBe('/studio?mode=field&pattern=knot')
  expect(fromLumen('/dots/?ref=home&mode=text&word=Luz+%26+%E2%98%80')).toBe(
    '/studio?ref=home&mode=text&word=Luz+%26+%E2%98%80'
  )
  expect(fromLumen('/dots?mode=text&word=C%252B%252B#mode=draw&cells=zz')).toBe(
    '/studio?mode=text&word=C%252B%252B#mode=draw&cells=zz'
  )
})

test('a fragment never becomes a query, and a tracking query alone is dropped', () => {
  expect(fromLumen('/dots?utm_source=newsletter&ref=docs')).toBe('/studio')
  expect(fromLumen('/dots?utm_source=newsletter#mode=text&word=Hi')).toBe('/studio#mode=text&word=Hi')
  expect(fromLumen('/dots?modes=field')).toBe('/studio')
  expect(fromLumen('/dots#mode=field')?.includes('?')).toBe(false)
})

test('the incoming host, query and fragment cannot choose a different destination site', () => {
  const link = new URL('https://example.org/dots?to=//example.org#//example.org')
  expect(legacyStudioPath(link)).toBe('/studio#//example.org')

  const preset = new URL('https://example.org/dots?mode=field&to=//example.org')
  expect(legacyStudioPath(preset)).toBe('/studio?mode=field&to=//example.org')
})

test('named gallery presets and private layers survive a migration together', () => {
  const layer = '#mode=text&word=Hi&layer=mode%3Dfield%26pattern%3Dknot'
  expect(fromLumen('/dots?preset=cosmic-lumen')).toBe('/studio?preset=cosmic-lumen')
  expect(fromLumen(`/dots?preset=cosmic-lumen${layer}`)).toBe(`/studio?preset=cosmic-lumen${layer}`)
  expect(fromLumen(`/dots?mode=text&word=${'a'.repeat(590000)}${layer}`)).toBe(`/studio${layer}`)
})
