import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/figma',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4761' },
  // Each released plugin build is previewed from the same project root. Vite 8.4 allows one
  // preview process per root unless the lock is bypassed, and these servers serve separate outDirs.
  webServer: [
    {
      command: 'pnpm --filter @santi020k/lumen-figma-plugin exec vite --host 127.0.0.1 --port 4761 --strictPort',
      url: 'http://127.0.0.1:4761',
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/5.0.0/dist --host 127.0.0.1 --port 4762 --strictPort',
      url: 'http://127.0.0.1:4762',
      timeout: 180_000,
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/4.4.0/dist --host 127.0.0.1 --port 4763 --strictPort',
      url: 'http://127.0.0.1:4763',
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/7.2.0/dist --host 127.0.0.1 --port 4768 --strictPort',
      url: 'http://127.0.0.1:4768',
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/7.1.0/dist --host 127.0.0.1 --port 4767 --strictPort',
      url: 'http://127.0.0.1:4767',
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/7.0.0/dist --host 127.0.0.1 --port 4766 --strictPort',
      url: 'http://127.0.0.1:4766',
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/6.2.0/dist --host 127.0.0.1 --port 4765 --strictPort',
      url: 'http://127.0.0.1:4765',
      reuseExistingServer: !process.env.CI
    },
    {
      command:
        'pnpm --filter @santi020k/lumen-figma-plugin exec vite preview --bypass-lock --outDir .verification/6.0.0/dist --host 127.0.0.1 --port 4764 --strictPort',
      url: 'http://127.0.0.1:4764',
      reuseExistingServer: !process.env.CI
    }
  ]
})
