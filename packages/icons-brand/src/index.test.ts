import { getRegisteredLumenIconNames } from '@santi020k/lumen-core'
import { getLumenIcon, renderLumenIconSvg, resolveLumenIconName } from '@santi020k/lumen-core/icons'
import { describe, expect, test as it } from 'vitest'

import { lumenBrandIconNames, lumenBrandIcons, registerLumenBrandIcons } from './index.js'

describe('Lumen brand icons', () => {
  it('ships the complete free brand catalog without the retired X alias', () => {
    expect(lumenBrandIconNames.length).toBeGreaterThan(570)
    expect(lumenBrandIconNames).toEqual(
      expect.arrayContaining([
        'apple',
        'discord',
        'figma',
        'github',
        'linkedin',
        'medium',
        'whatsapp',
        'x-twitter',
        'youtube'
      ])
    )
    expect(lumenBrandIcons.github?.style).toBe('fill')
    // Lumen 6 removed the brand:x alias; brand:x-twitter is the only X mark.
    expect(Object.hasOwn(lumenBrandIcons, 'x')).toBe(false)
    expect(lumenBrandIcons['x-twitter']?.style).toBe('fill')
  })

  it('registers namespaced icons with the shared renderer', () => {
    expect(resolveLumenIconName('brand:github')).toBeUndefined()

    const registeredIcons = registerLumenBrandIcons()

    expect(registeredIcons?.github).toBe(lumenBrandIcons.github)

    expect(resolveLumenIconName('brand:github')).toBe('brand:github')
    expect(getRegisteredLumenIconNames()).toContain('brand:linkedin')
    expect(getLumenIcon('brand:whatsapp')).toBe(lumenBrandIcons.whatsapp)
    expect(getLumenIcon('brand:youtube')).toBe(lumenBrandIcons.youtube)

    expect(lumenBrandIconNames).not.toContain('x')

    const svg = renderLumenIconSvg('brand:x-twitter')

    expect(svg).toContain('class="ui-icon__svg brand-x-twitter"')
    expect(svg).toContain('fill="currentColor"')
    expect(svg).toContain('stroke="none"')
    expect(svg).toContain('viewBox="0 0 448 512"')
  })

  it('is safe to register repeatedly', () => {
    registerLumenBrandIcons()
    registerLumenBrandIcons()

    expect(resolveLumenIconName('brand:medium')).toBe('brand:medium')
  })
})
