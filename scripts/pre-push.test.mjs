import assert from 'node:assert/strict'
import test from 'node:test'

import { planPrePush } from './pre-push.mjs'

const base = 'a'.repeat(40)
const head = 'b'.repeat(40)

test('a tree that validate passed on skips the affected checks', () => {
  assert.deepEqual(planPrePush({ env: { QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head }, validated: true }), {
    skip: true
  })
})

test("Quality's verified push range narrows the affected checks to the pushed commits", () => {
  const plan = planPrePush({
    env: { PATH: '/bin', QUALITY_PUSH_BASE: base, QUALITY_PUSH_HEAD: head },
    validated: false
  })

  assert.equal(plan.env.TURBO_SCM_BASE, base)

  assert.equal(plan.env.TURBO_SCM_HEAD, head)

  assert.equal(plan.env.PATH, '/bin')
})

test('new branches, multi-ref pushes and manual runs compare with main', () => {
  for (const env of [{}, { QUALITY_PUSH_BASE: base }, { QUALITY_PUSH_HEAD: head }, { QUALITY_PUSH_BASE: '' }]) {
    const plan = planPrePush({ env: { ...env, TURBO_SCM_BASE: 'origin/main' }, validated: false })

    assert.equal(plan.range, 'main')

    // An explicit base the caller chose still reaches check-affected-files.
    assert.equal(plan.env.TURBO_SCM_BASE, 'origin/main')

    assert.equal(plan.env.TURBO_SCM_HEAD, undefined)
  }
})
