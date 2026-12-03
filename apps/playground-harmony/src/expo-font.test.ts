import { describe, expect, test as it, vi } from 'vitest'

import { useFonts as readFontState } from './expo-font'

vi.mock('@santi020k/lumen-playground-react-native/src/playground-theme', () => ({
  playgroundFontSources: { Inter: 1 }
}))

const unregisteredSources: Readonly<Record<string, number>>[] = [{ Manrope: 2 }, { Inter: 2 }, { Inter: 1, Manrope: 2 }]

describe('HarmonyOS native font registration', () => {
  it('acknowledges the bundled Inter asset registered by the native host', () => {
    expect(readFontState({ Inter: 1 })).toEqual([true, null])
  })

  it('is ready when no custom fonts are requested', () => {
    expect(readFontState({})).toEqual([true, null])
  })

  it.each(unregisteredSources)('returns an error for an unregistered family or a different asset: %o', sources => {
    const [loaded, error] = readFontState(sources)

    expect(loaded).toBe(false)
    expect(error).toBeInstanceOf(Error)
    expect(error?.message).toContain('has not registered the requested font asset')
  })
})
