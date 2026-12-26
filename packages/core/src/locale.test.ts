// cspell:words Réessayer Reintentar Nenhum resultado Completa
// cspell:words جارٍ التحميل
import { describe, expect, test as it } from 'vitest'

import { lumenLocales, resolveLumenLocale, resolveLumenMessages, resolveLumenValidationMessages } from './locale.js'

describe('shared component copy', () => {
  it.each(lumenLocales)('provides independent complete %s messages', locale => {
    const messages = resolveLumenMessages(locale)
    const values = [
      messages.loading,
      messages.empty,
      messages.error,
      messages.retry,
      messages.required,
      messages.invalid,
      messages.saving,
      messages.saved,
      messages.cancelled
    ]

    expect(values.every(value => value.trim().length > 0)).toBe(true)
    messages.saved = 'Custom'
    expect(resolveLumenMessages(locale).saved).not.toBe('Custom')
  })

  it('selects regional language packs and falls back safely', () => {
    expect(resolveLumenLocale('fr-ca')).toBe('fr-CA')
    expect(resolveLumenMessages('fr-CA').retry).toBe('Réessayer')
    expect(resolveLumenMessages('es-CO').retry).toBe('Reintentar')
    expect(resolveLumenMessages('pt-BR').empty).toBe('Nenhum resultado')
    expect(resolveLumenMessages('ar-EG').loading).toBe('جارٍ التحميل…')
    expect(resolveLumenMessages('de').retry).toBe('Try again')
    expect(resolveLumenMessages('invalid_locale').retry).toBe('Try again')
  })

  it('explicit product copy wins while empty overrides retain meaningful defaults', () => {
    expect(resolveLumenMessages('fr', { retry: 'Reload invoices', error: '' })).toMatchObject({
      retry: 'Reload invoices',
      error: resolveLumenMessages('fr').error
    })
  })
})

describe('validation copy', () => {
  it.each(lumenLocales)('keeps every limit in the %s messages', locale => {
    const messages = resolveLumenValidationMessages(locale)

    expect(Object.values(messages)).not.toContain('')
    expect(messages.required).toBe(resolveLumenMessages(locale).required)
    expect(messages.min).toContain('{min}')
    expect(messages.earliest).toContain('{min}')
    expect(messages.max).toContain('{max}')
    expect(messages.latest).toContain('{max}')
    expect(messages.step).toContain('{step}')
    expect(messages.tooShort).toContain('{minlength}')
    expect(messages.tooLong).toContain('{maxlength}')
  })

  it('keeps the default for an empty override', () => {
    const defaults = resolveLumenValidationMessages('es')

    expect(resolveLumenValidationMessages('es-CO', { email: '', required: 'Completa este campo.' })).toEqual({
      ...defaults,
      required: 'Completa este campo.'
    })
  })
})
