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

export const playwrightWorkers = resolvePlaywrightWorkers()
export const docsVisualWorkers = resolvePlaywrightWorkers(process.env, availableParallelism(), 'docs-visual')
