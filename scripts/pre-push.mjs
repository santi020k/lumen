import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

import { isValidated } from './lib/validation-stamp.mjs'

/**
 * Decide what the pre-push hook runs. A tree that `pnpm run validate` passed on needs nothing more.
 * Otherwise the affected checks compare with the remote branch when Quality verified the push as
 * one fast-forward of an existing branch (`expose_push_range`), and with main for anything else.
 * @param {{ validated: boolean, env: Record<string, string | undefined> }} context
 */
export const planPrePush = ({ validated, env }) => {
  if (validated) return { skip: true }

  const base = env.QUALITY_PUSH_BASE
  const head = env.QUALITY_PUSH_HEAD

  if (!base || !head) return { env: { ...env }, range: 'main' }

  return {
    env: { ...env, TURBO_SCM_BASE: base, TURBO_SCM_HEAD: head },
    range: `${base.slice(0, 12)}..${head.slice(0, 12)}`
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const plan = planPrePush({ env: process.env, validated: isValidated(process.cwd()) })

  if (plan.skip) {
    process.stdout.write('pnpm run validate already passed on this tree; skipping the affected checks.\n')
  } else {
    process.stdout.write(
      `Checking what changed since ${plan.range === 'main' ? 'main' : `the remote branch (${plan.range})`}.\n`
    )

    const result = spawnSync('pnpm', ['run', 'check:affected'], { env: plan.env, stdio: 'inherit' })

    process.exitCode = result.status ?? 1
  }
}
