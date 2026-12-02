import { playgroundFontSources } from '@santi020k/lumen-playground-react-native/src/playground-theme'

/**
 * The native host registers Inter before starting JavaScript. This adapter only acknowledges
 * that exact bundled asset; Expo's native font loader is not available on HarmonyOS.
 */
export const useFonts = (sources: Readonly<typeof playgroundFontSources>): [boolean, Error | null] => {
  for (const [family, source] of Object.entries(sources)) {
    if (family !== 'Inter' || source !== playgroundFontSources.Inter) {
      return [false, new Error(`The HarmonyOS host has not registered the requested font asset for ${family}.`)]
    }
  }

  return [true, null]
}
