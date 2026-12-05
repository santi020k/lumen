import { describe, expect, test as it } from 'vitest'

import { resolveLumenLinkAction, resolveLumenLinkUnderline } from './link-recipes.js'

describe('link actions', () => {
  it('opens absolute http and https destinations', () => {
    expect(resolveLumenLinkAction('https://lumen.santi020k.com/docs', false, false)).toEqual({
      destination: 'https://lumen.santi020k.com/docs',
      enabled: true
    })
    expect(resolveLumenLinkAction('HTTP://example.com:8080/a?b=c#d', false, false)).toEqual({
      destination: 'http://example.com:8080/a?b=c#d',
      enabled: true
    })
  })

  it('never opens relative, credentialed or non-web destinations, and disables a link with nothing to do', () => {
    for (const unsafe of [
      undefined,
      '',
      '/privacy',
      '//example.com/protocol-relative',
      'privacy',
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      'data:text/html,hi',
      'mailto:team@example.com',
      'tel:+15555550100',
      'file:///etc/passwd',
      'https://user:secret@example.com/',
      'https://',
      ' https://example.com/'
    ]) {
      expect(resolveLumenLinkAction(unsafe, false, false)).toEqual({ destination: undefined, enabled: false })
    }
  })

  it('lets a press handler act without a destination, and disabled links never act', () => {
    expect(resolveLumenLinkAction(undefined, true, false)).toEqual({ destination: undefined, enabled: true })
    expect(resolveLumenLinkAction('javascript:alert(1)', true, false)).toEqual({
      destination: undefined,
      enabled: true
    })
    expect(resolveLumenLinkAction('https://example.com/', true, true).enabled).toBe(false)
    expect(resolveLumenLinkAction('https://example.com/', false, true).enabled).toBe(false)
  })

  it('checks adversarially long input in linear time', () => {
    const started = performance.now()

    expect(resolveLumenLinkAction(`https://${'a'.repeat(200_000)}@${'b'.repeat(200_000)}`, false, false).enabled).toBe(
      false
    )
    expect(resolveLumenLinkAction(`https://${'/'.repeat(200_000)}`, false, false).enabled).toBe(false)
    expect(resolveLumenLinkAction(`javascript:${'https://'.repeat(50_000)}`, false, false).enabled).toBe(false)
    expect(performance.now() - started).toBeLessThan(1000)
  })
})

describe('link underline', () => {
  it('keeps web links underlined and underlines native links only while pressed', () => {
    expect(resolveLumenLinkUnderline('web', false)).toBe('underline')
    expect(resolveLumenLinkUnderline('ios', false)).toBe('none')
    expect(resolveLumenLinkUnderline('android', true)).toBe('underline')
  })
})
