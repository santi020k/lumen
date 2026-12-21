import { describe, expect, test as it, vi } from 'vitest'

import { isPlaygroundFontLoaded, usePlaygroundFonts } from './playground-fonts'

vi.mock('react-native', () => ({ Platform: { OS: 'harmony' } }))
vi.mock('@santi020k/lumen-react-native', async () => {
  const { createLumenTheme } = await import('../../../packages/react-native/src/theme')
  return { createLumenTheme }
})
vi.mock('expo-font', () => ({
  useFonts: (sources: Readonly<Record<string, number>>): [boolean, Error | null] =>
    Object.keys(sources).every(family => family === 'Inter')
      ? [true, null]
      : [false, new Error('The native host has not registered this family.')]
}))

describe('playground font registration', () => {
  it('keeps registered Inter when other native families, such as Geist, need a system fallback', () => {
    const fonts = usePlaygroundFonts()
    expect(isPlaygroundFontLoaded('lumen', fonts)).toBe(true)
    expect(isPlaygroundFontLoaded('glass', fonts)).toBe(true)
    expect(isPlaygroundFontLoaded('santi020k', fonts)).toBe(true)
    expect(isPlaygroundFontLoaded('voltage', fonts)).toBe(true)
    expect(isPlaygroundFontLoaded('studio', fonts)).toBe(true)
    expect(isPlaygroundFontLoaded('mono', fonts)).toBe(false)
    expect(isPlaygroundFontLoaded('mono', { ...fonts, 'jetbrains-mono': true })).toBe(true)
    expect(isPlaygroundFontLoaded('aura', fonts)).toBe(false)
    expect(isPlaygroundFontLoaded('classic', fonts)).toBe(false)
    expect(isPlaygroundFontLoaded('luminous', fonts)).toBe(false)
    expect(isPlaygroundFontLoaded('signal', fonts)).toBe(false)
    expect(isPlaygroundFontLoaded('paper', fonts)).toBe(true)
  })
})
