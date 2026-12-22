// cspell:words encontrada existe
import { describe, expect, test as it } from 'vitest'

import {
  lumenErrorStateAnnouncements,
  lumenErrorStateHomeLabel,
  lumenErrorStateKinds,
  lumenErrorStateLayouts,
  lumenErrorStateNotFoundDefaults,
  lumenErrorStateNotFoundIcon,
  resolveLumenErrorStateCopy,
  resolveLumenErrorStateKind
} from './error-state.js'
import { getLumenIcon } from './icons.js'

describe('error state contract', () => {
  it('publishes stable semantic options', () => {
    expect(lumenErrorStateKinds).toEqual(['error', 'offline', 'not-found'])
    expect(lumenErrorStateLayouts).toEqual(['compact', 'default', 'page'])
    expect(lumenErrorStateAnnouncements).toEqual(['assertive', 'off', 'polite'])
  })

  it('draws the not-found state with an icon from the catalog', () => {
    expect(getLumenIcon(lumenErrorStateNotFoundIcon)?.name).toBe('file-question-mark')
  })

  it('falls back to the generic kind for unknown values', () => {
    expect(resolveLumenErrorStateKind('not-found')).toBe('not-found')
    expect(resolveLumenErrorStateKind('offline')).toBe('offline')

    for (const value of ['missing', '', undefined, 404, null]) expect(resolveLumenErrorStateKind(value)).toBe('error')
  })
})

describe('resolveLumenErrorStateCopy', () => {
  it('keeps the copy of other kinds as given', () => {
    expect(resolveLumenErrorStateCopy({ description: 'Try again.', title: 'Could not load projects' })).toEqual({
      description: 'Try again.',
      home: undefined,
      kind: 'error',
      title: 'Could not load projects'
    })
    expect(resolveLumenErrorStateCopy({ kind: 'offline' })).toEqual({
      description: undefined,
      home: undefined,
      kind: 'offline',
      title: ''
    })
  })

  it('fills a not-found state with default copy', () => {
    expect(resolveLumenErrorStateCopy({ kind: 'not-found' })).toEqual({
      description: lumenErrorStateNotFoundDefaults.description,
      home: undefined,
      kind: 'not-found',
      title: lumenErrorStateNotFoundDefaults.title
    })
    expect(resolveLumenErrorStateCopy({ kind: 'not-found', title: '   ' }).title).toBe('Page not found')
  })

  it('lets every not-found string be localized or removed', () => {
    expect(
      resolveLumenErrorStateCopy({
        description: 'Esta página no existe.',
        homeHref: '/es/',
        homeLabel: 'Ir al inicio',
        kind: 'not-found',
        title: 'Página no encontrada'
      })
    ).toEqual({
      description: 'Esta página no existe.',
      home: { href: '/es/', label: 'Ir al inicio' },
      kind: 'not-found',
      title: 'Página no encontrada'
    })
    expect(resolveLumenErrorStateCopy({ description: '', kind: 'not-found' }).description).toBeUndefined()
  })

  it('adds a home link in any kind with the default label', () => {
    expect(resolveLumenErrorStateCopy({ homeHref: '/', title: 'Offline' }).home).toEqual({
      href: '/',
      label: lumenErrorStateHomeLabel
    })
    expect(
      resolveLumenErrorStateCopy({ homeHref: 'https://example.com', homeLabel: ' ', kind: 'not-found' }).home
    ).toEqual({
      href: 'https://example.com/',
      label: 'Go to the home page'
    })
  })

  it('drops unsafe home destinations', () => {
    for (const homeHref of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', '', 'a'.repeat(4096)]) {
      expect(resolveLumenErrorStateCopy({ homeHref, kind: 'not-found' }).home).toBeUndefined()
    }
  })
})
