import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { expect, test } from 'vitest'

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))

// Astro 7 drops the space at a line break between prose and an inline element. `lumen add` copies these
// templates into consumer projects, so the repository checker guards them; `pnpm run fix:inline-whitespace`
// adds the `{' '}` that keeps the space.
test('installable Astro templates keep every space next to an inline element', () => {
  const result = spawnSync(process.execPath, ['scripts/check-inline-whitespace.mjs', 'packages/lumen/templates'], {
    cwd: repoRoot,
    encoding: 'utf8'
  })

  expect(result.stdout).toBe('')
  expect(result.status).toBe(0)
}, 60_000)
