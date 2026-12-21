import { afterAll, vi } from 'vitest'

// Full registration starts lazy chart and phone imports. Finish them before jsdom tears down the registry.
afterAll(async () => {
  await vi.dynamicImportSettled()
})
