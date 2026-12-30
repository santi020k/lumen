import { availableParallelism } from 'node:os'

const hostedRunnerWorkers = 4
const localWorkers = 2

/**
 * Resolves the worker count shared by every parallel Playwright suite.
 *
 * `LUMEN_PLAYWRIGHT_WORKERS` overrides the default. CI uses up to four workers, capped by the
 * cores the host exposes. Local runs keep two workers.
 */
export const resolvePlaywrightWorkers = (
  env: Readonly<Record<string, string | undefined>> = process.env,
  cores: number = availableParallelism(),
  suite: 'default' | 'docs-visual' = 'default'
): number => {
  const requested = env.LUMEN_PLAYWRIGHT_WORKERS

  if (requested !== undefined && requested !== '') {
    if (!/^[1-9]\d{0,2}$/u.test(requested)) {
      throw new Error(`LUMEN_PLAYWRIGHT_WORKERS must be a positive integer, received: ${requested}`)
    }

    return Number(requested)
  }

  if (!env.CI) return localWorkers

  // On the three-core macOS runner, concurrent full-page Chromium captures have stalled
  // before producing any pixels. Leave a core free for rendering and PNG encoding.
  const limit = suite === 'docs-visual' && env.RUNNER_OS === 'macOS' ? 2 : hostedRunnerWorkers

  return Math.max(1, Math.min(limit, cores))
}

// Only local pre-push steps opt in. Verify the checkout again before every preview.
export const sharedDocsPreview = (
  port: string,
  env: Readonly<Record<string, string | undefined>> = process.env
): string | undefined => {
  const directory = env.LUMEN_SHARED_DOCS_OUT_DIR
  if (!directory) return undefined

  if (!/^\.astro\/shared-docs\/[0-9a-f]{64}$/u.test(directory) || !/^\d{1,5}$/u.test(port))
    throw new Error('Invalid shared docs preview directory or port')

  return `node scripts/shared-docs-build.mjs ensure ${directory} && LUMEN_DOCS_OUT_DIR=${directory} node apps/docs/node_modules/astro/bin/astro.mjs preview --root apps/docs --ignore-lock --host 127.0.0.1 --port ${port}`
}

export const playwrightWorkers = resolvePlaywrightWorkers()
export const docsVisualWorkers = resolvePlaywrightWorkers(process.env, availableParallelism(), 'docs-visual')
