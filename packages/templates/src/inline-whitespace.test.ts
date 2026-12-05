import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { expect, test } from 'vitest'

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))

// Astro 7 drops the space at a line break between prose and an inline element. The repository checker
// finds those breaks; `pnpm run fix:inline-whitespace` adds the `{' '}` that keeps them.
test('templates keep every space next to an inline element', () => {
  const result = spawnSync(process.execPath, ['scripts/check-inline-whitespace.mjs', 'packages/templates/src'], {
    cwd: repoRoot,
    encoding: 'utf8'
  })

  expect(result.stdout).toBe('')
  expect(result.status).toBe(0)
}, 60_000)
