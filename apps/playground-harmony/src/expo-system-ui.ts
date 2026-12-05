import type { ColorValue } from 'react-native'

type SetBackgroundColorAsync = (color: ColorValue | null) => Promise<void>

/**
 * Expo modules do not run on HarmonyOS. Metro resolves the shared playground's `expo-system-ui`
 * import here. The HarmonyOS host draws its own window background, so the root color stays unchanged.
 */
export const setBackgroundColorAsync: SetBackgroundColorAsync = () => Promise.resolve()
