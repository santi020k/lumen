import { describe, expect, test as it } from 'vitest'

import { setBackgroundColorAsync } from './expo-system-ui'

describe('HarmonyOS system UI adapter', () => {
  it.each(['#ffffff', null])('settles without changing the root background for %o', async color => {
    await expect(setBackgroundColorAsync(color)).resolves.toBeUndefined()
  })
})
